"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { ComponentRef } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import { shellRadius } from "@/lib/parser/force-layout";

/**
 * Damped camera controller that frames newly loaded graphs and glides smoothly
 * to focused nodes, while always yielding immediately when the user orbits or
 * scrolls.
 */
export function CameraRig() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  const graph = useGraphStore((s) => s.graph);
  const nodeIndex = useGraphStore((s) => s.nodeIndex);
  const focusNodeId = useGraphStore((s) => s.focusNodeId);
  const focusTick = useGraphStore((s) => s.focusTick);
  const resetCameraTick = useGraphStore((s) => s.resetCameraTick);

  const goalPos = useRef<THREE.Vector3 | null>(null);
  const goalTarget = useRef<THREE.Vector3 | null>(null);

  // Frame the entire constellation when resetting or loading a new graph.
  useEffect(() => {
    const depth = Math.max(1, graph?.metadata.maxDepth ?? 2);
    const r = shellRadius(depth);
    const dist = Math.max(17, r * 2.15);
    goalTarget.current = new THREE.Vector3(0, -0.2, 0);
    goalPos.current = new THREE.Vector3(dist * 0.48, dist * 0.42, dist * 0.96);
  }, [resetCameraTick, graph?.id, graph?.metadata.maxDepth]);

  // Smooth fly-to when a specific node is focused.
  useEffect(() => {
    if (!focusNodeId || focusTick === 0) return;
    const node = nodeIndex[focusNodeId];
    if (!node?.position) return;

    const target = new THREE.Vector3(
      node.position[0],
      node.position[1],
      node.position[2],
    );
    // Offset radially outward so we see the node with its parent constellation behind.
    const radial = target.clone();
    if (radial.lengthSq() < 0.01) {
      radial.set(0.55, 0.35, 1);
    }
    radial.normalize();
    const distance = node.category === "root" ? 10 : 6.4;
    const pos = target
      .clone()
      .addScaledVector(radial, distance)
      .add(new THREE.Vector3(0, 1.4, 0));

    goalTarget.current = target;
    goalPos.current = pos;
  }, [focusNodeId, focusTick, nodeIndex]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !goalPos.current || !goalTarget.current) return;

    const lerpFactor = 1 - Math.exp(-delta * 4.8);
    camera.position.lerp(goalPos.current, lerpFactor);
    controls.target.lerp(goalTarget.current, lerpFactor);
    controls.update();

    if (
      camera.position.distanceTo(goalPos.current) < 0.04 &&
      controls.target.distanceTo(goalTarget.current) < 0.04
    ) {
      goalPos.current = null;
      goalTarget.current = null;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.065}
      rotateSpeed={0.5}
      zoomSpeed={0.78}
      panSpeed={0.6}
      minDistance={3.2}
      maxDistance={110}
      onStart={() => {
        goalPos.current = null;
        goalTarget.current = null;
      }}
    />
  );
}
