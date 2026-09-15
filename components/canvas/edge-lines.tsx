// components/canvas/edge-lines.tsx
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import type { GraphEdge, GraphNode } from "@/types/graph";

/* -------------------------------------------------------------------------- */
/* Shared time uniform — every edge material reads the same clock so the      */
/* pulses stay in lock-step. Reads as "data flowing through the network"      */
/* rather than independent wires twitching.                                   */
/* -------------------------------------------------------------------------- */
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
  varying vec2 vUv;

  void main() {
    // Moving highlight travelling from source (vUv.y = 0) to target (vUv.y = 1).
    // Two smoothsteps form a soft band instead of a hard-edged stripe.
    float t = fract(vUv.y - uTime * uSpeed);
    float pulse = smoothstep(0.0, 0.08, t) * smoothstep(0.30, 0.14, t);

    // Fade at both ends so the line doesn't hard-clip at the node surface.
    float ends = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);

    float alpha = (uOpacity + pulse * uPulse) * ends;
    vec3 col = uColor + vec3(pulse) * 0.9;

    gl_FragColor = vec4(col, alpha);
  }
`;

interface EdgeMaterialSpec {
  color: string;
  opacity: number;
  speed: number;
  pulse: number;
}

function makeEdgeMaterial({
  color,
  opacity,
  speed,
  pulse,
}: EdgeMaterialSpec): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      // Same object reference across all materials — one writer, many readers.
      uTime: sharedTime,
      uSpeed: { value: speed },
      uPulse: { value: pulse },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/* -------------------------------------------------------------------------- */
/* Three shared materials for the three visual states. Reusing instances       */
/* means Three.js batches by material and the GPU uploads uniforms once.       */
/* -------------------------------------------------------------------------- */
const EDGE_MATERIAL = {
  inactive: makeEdgeMaterial({
    color: "#94a3b8", // slate-400 — readable, not muddy
    opacity: 0.3,
    speed: 0.3,
    pulse: 0.55,
  }),
  active: makeEdgeMaterial({
    color: "#67e8f9", // cyan-300 — brighter than the node hue so it pops
    opacity: 0.85,
    speed: 0.95,
    pulse: 1.3,
  }),
  dimmed: makeEdgeMaterial({
    color: "#334155", // slate-700 — recedes but stays legible
    opacity: 0.06,
    speed: 0.12,
    pulse: 0.0,
  }),
};

interface Props {
  edges: GraphEdge[];
  nodeById: Map<string, GraphNode>;
}

export function EdgeLines({ edges, nodeById }: Props) {
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const active = hoveredNodeId ?? selectedNodeId;

  // Single clock tick drives every edge's pulse.
  useFrame((state) => {
    sharedTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      {edges.map((edge) => {
        const a = nodeById.get(edge.source);
        const b = nodeById.get(edge.target);
        if (!a?.position || !b?.position) return null;

        const isActive = active === edge.source || active === edge.target;
        const isDimmed = active !== null && !isActive;

        const material = isDimmed
          ? EDGE_MATERIAL.dimmed
          : isActive
            ? EDGE_MATERIAL.active
            : EDGE_MATERIAL.inactive;

        // Midpoint
        const mid: [number, number, number] = [
          (a.position[0] + b.position[0]) / 2,
          (a.position[1] + b.position[1]) / 2,
          (a.position[2] + b.position[2]) / 2,
        ];

        // Direction vector
        const dir: [number, number, number] = [
          b.position[0] - a.position[0],
          b.position[1] - a.position[1],
          b.position[2] - a.position[2],
        ];
        const len = Math.hypot(dir[0], dir[1], dir[2]) || 0.001;

        // Rotation to align +Y with dir (axis-angle → Euler approximation).
        const up: [number, number, number] = [0, 1, 0];
        const axis: [number, number, number] = [
          up[1] * dir[2] - up[2] * dir[1],
          up[2] * dir[0] - up[0] * dir[2],
          up[0] * dir[1] - up[1] * dir[0],
        ];
        const axisLen = Math.hypot(axis[0], axis[1], axis[2]) || 0.001;
        const dot = (up[0] * dir[0] + up[1] * dir[1] + up[2] * dir[2]) / len;
        const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
        const nx = (axis[0] / axisLen) * angle;
        const ny = (axis[1] / axisLen) * angle;
        const nz = (axis[2] / axisLen) * angle;

        // Slightly wider than before — 0.014 vs 0.012 — but the perceived
        // "thickness" is mostly from the shader now, not geometry.
        const radius = 0.014 * edge.weight;

        return (
          <mesh
            key={edge.id}
            position={mid}
            rotation={[nx, ny, nz]}
            material={material}
          >
            <cylinderGeometry args={[radius, radius, len, 6, 1, true]} />
          </mesh>
        );
      })}
    </group>
  );
}
