"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import type { Mesh } from "three";
import type { GraphNode, NodeCategory } from "@/types/graph";
import { useGraphStore } from "@/store/use-graph-store";
import { NodeShell } from "@/components/canvas/node-shell";

const CATEGORY_COLOR: Record<NodeCategory, string> = {
  root: "#fbbf24",
  production: "#22d3ee",
  development: "#a78bfa",
  peer: "#f472b6",
  optional: "#34d399",
};

function bloatColor(bloat: number): string {
  const r = Math.round(34 + bloat * 205);
  const g = Math.round(197 - bloat * 130);
  const b = Math.round(94 - bloat * 70);
  return `rgb(${r}, ${g}, ${b})`;
}

interface Props {
  node: GraphNode;
  dimmed: boolean;
}

export function NodeSphere({ node, dimmed }: Props) {
  const coreRef = useRef<Mesh>(null!);
  const ringRef = useRef<Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  const viewMode = useGraphStore((s) => s.viewMode);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectNode = useGraphStore((s) => s.selectNode);
  const hoverNode = useGraphStore((s) => s.hoverNode);

  const isSelected = selectedNodeId === node.id;
  const isHovered = hoveredNodeId === node.id || hovered;

  const baseColor =
    viewMode === "bloat"
      ? bloatColor(node.bloat)
      : CATEGORY_COLOR[node.category];
  const color = dimmed ? "#1a1c26" : baseColor;
  const emissiveIntensity = isSelected
    ? 2.4
    : isHovered
      ? 1.6
      : dimmed
        ? 0.08
        : 0.9;

  const radius =
    0.34 + node.bloat * 0.85 + (node.category === "root" ? 0.42 : 0);

  useFrame((state, delta) => {
    if (coreRef.current) {
      const target = isHovered || isSelected ? 1.18 : 1;
      const s = coreRef.current.scale;
      s.x += (target - s.x) * delta * 8;
      s.y += (target - s.y) * delta * 8;
      s.z += (target - s.z) * delta * 8;
    }
    if (ringRef.current && isSelected) {
      ringRef.current.rotation.z += delta * 0.6;
      ringRef.current.rotation.x =
        Math.sin(state.clock.elapsedTime * 0.4) * 0.3;
    }
  });

  const [x, y, z] = node.position ?? [0, 0, 0];

  return (
    <group position={[x, y, z]}>
      {/* Fresnel halo — the "atmosphere" */}
      {!dimmed && (
        <NodeShell
          radius={radius}
          color={baseColor}
          intensity={isSelected ? 2.6 : isHovered ? 2.0 : 1.6}
        />
      )}

      {/* Solid core */}
      <mesh
        ref={coreRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          hoverNode(node.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          hoverNode(null);
          document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          selectNode(node.id);
        }}
      >
        <sphereGeometry args={[radius, 40, 40]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          roughness={0.28}
          metalness={0.55}
          toneMapped={false}
        />
      </mesh>

      {/* Selection ring — thin torus, only on selected */}
      {isSelected && (
        <>
          <mesh ref={ringRef} rotation={[Math.PI / 2.4, 0, 0]}>
            <torusGeometry args={[radius * 1.9, 0.008, 8, 96]} />
            <meshBasicMaterial
              color={baseColor}
              transparent
              opacity={0.7}
              toneMapped={false}
            />
          </mesh>
          <pointLight color={baseColor} intensity={6} distance={6} decay={2} />
        </>
      )}

      {(isHovered || isSelected) && !dimmed && (
        <Billboard position={[0, radius * 2.1 + 0.35, 0]}>
          <Text
            fontSize={0.24}
            color="#f0f2f8"
            outlineWidth={0.008}
            outlineColor="#000000"
            anchorX="center"
            letterSpacing={0.02}
          >
            {node.name}
          </Text>
        </Billboard>
      )}
    </group>
  );
}
