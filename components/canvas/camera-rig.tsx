"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { ComponentRef, RefObject } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import { shellRadius } from "@/lib/parser/force-layout";

const MIN_DISTANCE = 3.2;
const MAX_DISTANCE = 92;

interface CameraRigProps {
  stageRef: RefObject<THREE.Group | null>;
  onUserInteract?: (active: boolean) => void;
}

/**
 * Frame-rate independent camera rig with:
 *  - Silky exponential inertial wheel zoom (works cleanly for mice & trackpads)
 *  - Smooth arc-like fly-to focus respecting the live idle rotation of `stageRef`
 *  - Instant yield when the user grabs or scrolls
 */
export function CameraRig({ stageRef, onUserInteract }: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, gl } = useThree();

  const graph = useGraphStore((s) => s.graph);
  const nodeIndex = useGraphStore((s) => s.nodeIndex);
  const focusNodeId = useGraphStore((s) => s.focusNodeId);
  const focusTick = useGraphStore((s) => s.focusTick);
  const resetCameraTick = useGraphStore((s) => s.resetCameraTick);

  const goalPos = useRef<THREE.Vector3 | null>(null);
  const goalTarget = useRef<THREE.Vector3 | null>(null);
  const desiredDistance = useRef<number | null>(null);
  const dirVec = useRef(new THREE.Vector3());
  const worldVec = useRef(new THREE.Vector3());

  // Intercept desktop wheel events in capture phase for exponential inertial zoom,
  // while leaving OrbitControls enableZoom intact for mobile pinch-to-zoom.
  useEffect(() => {
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      const controls = controlsRef.current;
      if (!controls) return;
      e.preventDefault();
      e.stopPropagation();

      // Any manual zoom cancels a running fly-to transition immediately.
      goalPos.current = null;
      goalTarget.current = null;

      // Normalise wheel delta across line-based mice and pixel-based trackpads.
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 24;
      else if (e.deltaMode === 2) delta *= 240;

      const currentDist =
        desiredDistance.current ?? camera.position.distanceTo(controls.target);
      const factor = Math.exp(Math.max(-180, Math.min(180, delta)) * 0.00145);
      desiredDistance.current = THREE.MathUtils.clamp(
        currentDist * factor,
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
    };

    dom.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => dom.removeEventListener("wheel", onWheel, true);
  }, [gl, camera]);

  // Frame the entire constellation cleanly on graph load or reset.
  useEffect(() => {
    const directCount = graph
      ? graph.nodes.filter((n) => n.depth === 1).length
      : 12;
    const hasTransitive = (graph?.metadata.maxDepth ?? 1) >= 2;
    const r = shellRadius(1, directCount) + (hasTransitive ? 3.4 : 0.8);
    const dist = Math.max(18.5, r * 2.15);

    desiredDistance.current = null;
    goalTarget.current = new THREE.Vector3(0, -0.15, 0);
    goalPos.current = new THREE.Vector3(dist * 0.36, dist * 0.44, dist * 0.9);
  }, [resetCameraTick, graph]);

  // Fly smoothly to the focused node using its live rotated world coordinates.
  useEffect(() => {
    if (!focusNodeId || focusTick === 0) return;
    const node = nodeIndex[focusNodeId];
    if (!node?.position) return;

    const target = worldVec.current.set(
      node.position[0],
      node.position[1],
      node.position[2],
    );
    if (stageRef.current) {
      stageRef.current.updateMatrixWorld();
      stageRef.current.localToWorld(target);
    }

    const radial = target.clone();
    if (radial.lengthSq() < 0.05) {
      radial.set(0.45, 0.36, 1);
    }
    radial.normalize();

    const dist = node.category === "root" ? 10.8 : node.isDirect ? 6.6 : 5.2;
    const pos = target
      .clone()
      .addScaledVector(radial, dist)
      .add(new THREE.Vector3(0, 1.45, 0));

    desiredDistance.current = null;
    goalTarget.current = target.clone();
    goalPos.current = pos;
  }, [focusNodeId, focusTick, nodeIndex, stageRef]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(rawDelta, 0.05);

    // 1) Smooth camera fly-in / zoom-out transitions.
    if (goalPos.current && goalTarget.current) {
      const k = 1 - Math.exp(-4.4 * dt);
      camera.position.lerp(goalPos.current, k);
      controls.target.lerp(goalTarget.current, k);
      controls.update();

      if (
        camera.position.distanceTo(goalPos.current) < 0.03 &&
        controls.target.distanceTo(goalTarget.current) < 0.03
      ) {
        goalPos.current = null;
        goalTarget.current = null;
      }
      return;
    }

    // 2) Smooth exponential inertial wheel zoom along the current view vector.
    if (desiredDistance.current !== null) {
      dirVec.current.subVectors(camera.position, controls.target);
      const currentDist = dirVec.current.length();
      if (currentDist > 0.001) {
        const k = 1 - Math.exp(-8.2 * dt);
        const nextDist =
          currentDist + (desiredDistance.current - currentDist) * k;
        dirVec.current.multiplyScalar(nextDist / currentDist);
        camera.position.copy(controls.target).add(dirVec.current);

        if (Math.abs(desiredDistance.current - nextDist) < 0.015) {
          desiredDistance.current = null;
        }
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.48}
      zoomSpeed={0.72}
      panSpeed={0.55}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      onStart={() => {
        goalPos.current = null;
        goalTarget.current = null;
        desiredDistance.current = null;
        onUserInteract?.(true);
      }}
      onEnd={() => {
        onUserInteract?.(false);
      }}
    />
  );
}
