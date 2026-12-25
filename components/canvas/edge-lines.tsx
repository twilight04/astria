"use client";

import { useMemo } from "react";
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

    // Taper smoothly near both endpoints so filaments tuck into nodes.
    float ends = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y);

    float alpha = (uOpacity + pulse * uPulse) * ends;
    vec3 col = uColor + vec3(0.95, 0.92, 0.85) * (pulse * 0.35);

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

const IDLE_MATERIALS: Record<EdgeKind, THREE.ShaderMaterial> = {
  production: makeEdgeMaterial(EDGE_KIND_COLOR.production, 0.16, 0.12, 0.18, 0.0),
  development: makeEdgeMaterial(EDGE_KIND_COLOR.development, 0.14, 0.1, 0.14, 0.25),
  peer: makeEdgeMaterial(EDGE_KIND_COLOR.peer, 0.16, 0.11, 0.16, 0.5),
  optional: makeEdgeMaterial(EDGE_KIND_COLOR.optional, 0.1, 0.08, 0.1, 0.75),
};

const ACTIVE_MATERIAL = makeEdgeMaterial("#e8cfa0", 0.55, 0.42, 0.45, 0.0);
const DIMMED_MATERIAL = makeEdgeMaterial("#47494f", 0.03, 0.05, 0.0, 0.0);

const SHARED_UNIT_CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
const UP = new THREE.Vector3(0, 1, 0);

interface EdgeTransform {
  id: string;
  edge: GraphEdge;
  mid: [number, number, number];
  quaternion: THREE.Quaternion;
  len: number;
  radius: number;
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

    for (const edge of edges) {
      const a = nodeById.get(edge.source);
      const b = nodeById.get(edge.target);
      if (!a?.position || !b?.position) continue;
      if (!visibleCategories[a.category] || !visibleCategories[b.category]) {
        continue;
      }

      start.set(a.position[0], a.position[1], a.position[2]);
      end.set(b.position[0], b.position[1], b.position[2]);
      delta.subVectors(end, start);
      const len = delta.length();
      if (len < 0.001) continue;

      const mid: [number, number, number] = [
        (start.x + end.x) * 0.5,
        (start.y + end.y) * 0.5,
        (start.z + end.z) * 0.5,
      ];

      // Exact unit-vector quaternion avoids Euler axis-angle distortion.
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        UP,
        delta.normalize(),
      );

      const radius = 0.0085 + Math.min(0.014, edge.weight * 0.007);
      result.push({ id: edge.id, edge, mid, quaternion, len, radius });
    }

    return result;
  }, [edges, nodeById, visibleCategories]);

  return (
    <group>
      {transforms.map(({ id, edge, mid, quaternion, len, radius }) => {
        const isActive =
          active !== null && (active === edge.source || active === edge.target);
        const isDimmed = active !== null && !isActive;

        const material = isDimmed
          ? DIMMED_MATERIAL
          : isActive
            ? ACTIVE_MATERIAL
            : IDLE_MATERIALS[edge.kind];

        const thickness = isActive ? radius * 1.9 : radius;

        return (
          <mesh
            key={id}
            geometry={SHARED_UNIT_CYLINDER}
            material={material}
            position={mid}
            quaternion={quaternion}
            scale={[thickness, len, thickness]}
            raycast={() => null}
          />
        );
      })}
    </group>
  );
}
