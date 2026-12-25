"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import { EDGE_KIND_COLOR } from "@/lib/theme";
import type { EdgeKind, GraphEdge, GraphNode } from "@/types/graph";

const sharedTime = { value: 0 };

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uPulse;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    float t = fract(vUv.y - uTime * uSpeed + uPhase);
    float pulse = smoothstep(0.0, 0.06, t) * smoothstep(0.24, 0.11, t);

    // Taper smoothly near both endpoints so filaments tuck cleanly into nodes.
    float ends = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);

    float alpha = (uOpacity + pulse * uPulse) * ends;
    vec3 col = uColor + vec3(0.95, 0.92, 0.84) * (pulse * 0.36);

    gl_FragColor = vec4(col, alpha);
  }
`;

function makeEdgeMaterial(
  color: string,
  opacity: number,
  speed: number,
  pulse: number,
  phase = 0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: sharedTime,
      uSpeed: { value: speed },
      uPulse: { value: pulse },
      uPhase: { value: phase },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

const SHARED_IDLE: Record<EdgeKind, THREE.ShaderMaterial> = {
  production: makeEdgeMaterial(EDGE_KIND_COLOR.production, 0.2, 0.11, 0.16, 0.0),
  development: makeEdgeMaterial(EDGE_KIND_COLOR.development, 0.17, 0.09, 0.14, 0.25),
  peer: makeEdgeMaterial(EDGE_KIND_COLOR.peer, 0.2, 0.1, 0.15, 0.5),
  optional: makeEdgeMaterial(EDGE_KIND_COLOR.optional, 0.13, 0.08, 0.1, 0.75),
};
const SHARED_ACTIVE = makeEdgeMaterial("#e8cfa0", 0.62, 0.42, 0.46, 0.0);
const SHARED_DIMMED = makeEdgeMaterial("#3d4047", 0.035, 0.04, 0.0, 0.0);

const SHARED_UNIT_CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
const UP = new THREE.Vector3(0, 1, 0);
const ACTIVE_COLOR = new THREE.Color("#e8cfa0");
const DIMMED_COLOR = new THREE.Color("#3b3f47");
const IDLE_COLOR: Record<EdgeKind, THREE.Color> = {
  production: new THREE.Color(EDGE_KIND_COLOR.production),
  development: new THREE.Color(EDGE_KIND_COLOR.development),
  peer: new THREE.Color(EDGE_KIND_COLOR.peer),
  optional: new THREE.Color(EDGE_KIND_COLOR.optional),
};

const MAX_ANIMATED_EDGES = 260;

interface EdgeTransform {
  id: string;
  edge: GraphEdge;
  mid: [number, number, number];
  quaternion: THREE.Quaternion;
  len: number;
  baseRadius: number;
  isClusterLink: boolean;
  phase: number;
}

interface SmoothEdgeProps {
  item: EdgeTransform;
  isActive: boolean;
  isDimmed: boolean;
}

function SmoothEdge({ item, isActive, isDimmed }: SmoothEdgeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      makeEdgeMaterial(
        EDGE_KIND_COLOR[item.edge.kind],
        item.isClusterLink ? 0.22 : 0.16,
        item.isClusterLink ? 0.14 : 0.1,
        item.isClusterLink ? 0.14 : 0.16,
        item.phase,
      ),
    [item.edge.kind, item.isClusterLink, item.phase],
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-6.5 * dt);

    const targetOpacity = isDimmed
      ? 0.035
      : isActive
        ? 0.66
        : item.isClusterLink
          ? 0.24
          : 0.17;
    const targetPulse = isDimmed ? 0.0 : isActive ? 0.45 : item.isClusterLink ? 0.12 : 0.15;
    const targetSpeed = isDimmed ? 0.04 : isActive ? 0.42 : item.isClusterLink ? 0.14 : 0.1;
    const targetColor = isDimmed
      ? DIMMED_COLOR
      : isActive
        ? ACTIVE_COLOR
        : IDLE_COLOR[item.edge.kind];

    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.ShaderMaterial;
    const u = mat.uniforms;
    u.uOpacity.value += (targetOpacity - u.uOpacity.value) * k;
    u.uPulse.value += (targetPulse - u.uPulse.value) * k;
    u.uSpeed.value += (targetSpeed - u.uSpeed.value) * k;
    u.uColor.value.lerp(targetColor, k);

    const targetThick = item.baseRadius * (isActive ? 2.05 : isDimmed ? 0.8 : 1);
    const s = meshRef.current.scale;
    const next = s.x + (targetThick - s.x) * k;
    s.set(next, item.len, next);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={SHARED_UNIT_CYLINDER}
      material={material}
      position={item.mid}
      quaternion={item.quaternion}
      scale={[item.baseRadius, item.len, item.baseRadius]}
      raycast={() => null}
    />
  );
}

interface Props {
  edges: GraphEdge[];
  nodeById: Map<string, GraphNode>;
}

export function EdgeLines({ edges, nodeById }: Props) {
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const visibleCategories = useGraphStore((s) => s.visibleCategories);
  const active = hoveredNodeId ?? selectedNodeId;

  useFrame((state) => {
    sharedTime.value = state.clock.elapsedTime;
  });

  const transforms = useMemo<EdgeTransform[]>(() => {
    const start = new THREE.Vector3();
    const end = new THREE.Vector3();
    const delta = new THREE.Vector3();
    const result: EdgeTransform[] = [];

    edges.forEach((edge, idx) => {
      const a = nodeById.get(edge.source);
      const b = nodeById.get(edge.target);
      if (!a?.position || !b?.position) return;
      if (!visibleCategories[a.category] || !visibleCategories[b.category]) {
        return;
      }

      start.set(a.position[0], a.position[1], a.position[2]);
      end.set(b.position[0], b.position[1], b.position[2]);
      delta.subVectors(end, start);
      const len = delta.length();
      if (len < 0.001) return;

      const mid: [number, number, number] = [
        (start.x + end.x) * 0.5,
        (start.y + end.y) * 0.5,
        (start.z + end.z) * 0.5,
      ];

      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        UP,
        delta.normalize(),
      );

      const isClusterLink = a.depth >= 1;
      const baseRadius =
        (isClusterLink ? 0.0075 : 0.01) + Math.min(0.012, edge.weight * 0.006);

      result.push({
        id: edge.id,
        edge,
        mid,
        quaternion,
        len,
        baseRadius,
        isClusterLink,
        phase: (idx * 0.173) % 1,
      });
    });

    return result;
  }, [edges, nodeById, visibleCategories]);

  // Smooth per-edge exponential transitions for typical graphs; batched fallback for huge ones.
  if (transforms.length <= MAX_ANIMATED_EDGES) {
    return (
      <group>
        {transforms.map((item) => {
          const isActive =
            active !== null &&
            (active === item.edge.source || active === item.edge.target);
          const isDimmed = active !== null && !isActive;
          return (
            <SmoothEdge
              key={item.id}
              item={item}
              isActive={isActive}
              isDimmed={isDimmed}
            />
          );
        })}
      </group>
    );
  }

  return (
    <group>
      {transforms.map(({ id, edge, mid, quaternion, len, baseRadius }) => {
        const isActive =
          active !== null && (active === edge.source || active === edge.target);
        const isDimmed = active !== null && !isActive;
        const material = isDimmed
          ? SHARED_DIMMED
          : isActive
            ? SHARED_ACTIVE
            : SHARED_IDLE[edge.kind];
        const thick = isActive ? baseRadius * 2 : baseRadius;

        return (
          <mesh
            key={id}
            geometry={SHARED_UNIT_CYLINDER}
            material={material}
            position={mid}
            quaternion={quaternion}
            scale={[thick, len, thick]}
            raycast={() => null}
          />
        );
      })}
    </group>
  );
}
