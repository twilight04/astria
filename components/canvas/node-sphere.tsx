"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import type { Group, Mesh } from "three";
import type { GraphNode } from "@/types/graph";
import { useGraphStore } from "@/store/use-graph-store";
import { bloatColor, CATEGORY_META } from "@/lib/theme";
import { NodeShell } from "@/components/canvas/node-shell";

interface Props {
  node: GraphNode;
  dimmed: boolean;
  isSearchMatch: boolean;
  hasActiveSearch: boolean;
}

export function NodeSphere({
  node,
  dimmed,
  isSearchMatch,
  hasActiveSearch,
}: Props) {
  const coreRef = useRef<Mesh>(null);
  const ringRef = useRef<Mesh>(null);
  const gyroRef = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);

  const viewMode = useGraphStore((s) => s.viewMode);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const showLabels = useGraphStore((s) => s.showLabels);
  const selectNode = useGraphStore((s) => s.selectNode);
  const hoverNode = useGraphStore((s) => s.hoverNode);
  const focusNode = useGraphStore((s) => s.focusNode);

  const isRoot = node.category === "root";
  const isSelected = selectedNodeId === node.id;
  const isHovered = hoveredNodeId === node.id || hovered;

  const baseColor = useMemo(() => {
    if (viewMode === "bloat" && !isRoot) {
      return bloatColor(node.bloat);
    }
    return CATEGORY_META[node.category].color;
  }, [viewMode, isRoot, node.bloat, node.category]);

  const effectiveDimmed = dimmed || (hasActiveSearch && !isSearchMatch && !isSelected);
  const color = effectiveDimmed ? CATEGORY_META[node.category].dimColor : baseColor;

  const emissiveIntensity = isSelected
    ? 1.15
    : isHovered
      ? 0.9
      : isSearchMatch
        ? 0.95
        : effectiveDimmed
          ? 0.04
          : isRoot
            ? 0.65
            : 0.32;

  const radius = isRoot
    ? 0.88
    : 0.24 + node.bloat * 0.56 + (node.isDirect ? 0.08 : 0);

  const shouldShowLabel =
    !effectiveDimmed &&
    (isSelected ||
      isHovered ||
      isSearchMatch ||
      (showLabels && (isRoot || (node.isDirect && node.bloat >= 0.22))));

  useFrame((state, delta) => {
    if (coreRef.current) {
      const target = isHovered || isSelected ? 1.14 : isSearchMatch ? 1.1 : 1;
      const s = coreRef.current.scale;
      const k = 1 - Math.exp(-delta * 10);
      s.x += (target - s.x) * k;
      s.y += (target - s.y) * k;
      s.z += (target - s.z) * k;
    }
    if (ringRef.current && isSelected) {
      ringRef.current.rotation.z += delta * 0.35;
      ringRef.current.rotation.x =
        Math.PI / 2.6 + Math.sin(state.clock.elapsedTime * 0.45) * 0.18;
    }
    if (gyroRef.current && isRoot) {
      gyroRef.current.rotation.y += delta * 0.08;
      gyroRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.22) * 0.12;
    }
  });

  const [x, y, z] = node.position ?? [0, 0, 0];

  return (
    <group position={[x, y, z]}>
      {/* Restrained optical Fresnel rim */}
      {!effectiveDimmed && (
        <NodeShell
          radius={radius}
          color={baseColor}
          intensity={isSelected ? 0.95 : isHovered ? 0.8 : isRoot ? 0.72 : 0.42}
          scaleFactor={isRoot ? 1.55 : 1.7}
        />
      )}

      {/* Primary satin mineral sphere */}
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
        onDoubleClick={(e) => {
          e.stopPropagation();
          focusNode(node.id);
        }}
      >
        <sphereGeometry args={[radius, isRoot ? 48 : 28, isRoot ? 48 : 28]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          roughness={isRoot ? 0.24 : 0.36}
          metalness={isRoot ? 0.72 : 0.45}
          toneMapped={!isSelected && !isRoot}
        />
      </mesh>

      {/* Root astrolabe gyro rings */}
      {isRoot && (
        <group ref={gyroRef} raycast={() => null}>
          <mesh rotation={[Math.PI / 2.2, 0.2, 0]}>
            <torusGeometry args={[radius * 1.52, 0.008, 8, 96]} />
            <meshBasicMaterial
              color="#e2b872"
              transparent
              opacity={effectiveDimmed ? 0.08 : 0.38}
            />
          </mesh>
          <mesh rotation={[Math.PI / 3.4, -0.5, 0.6]}>
            <torusGeometry args={[radius * 1.9, 0.005, 8, 96]} />
            <meshBasicMaterial
              color="#f4f3ef"
              transparent
              opacity={effectiveDimmed ? 0.04 : 0.16}
            />
          </mesh>
        </group>
      )}

      {/* Search match halo ring */}
      {isSearchMatch && !isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[radius * 1.65, 0.012, 8, 64]} />
          <meshBasicMaterial color="#e2b872" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Selection precision reticle */}
      {isSelected && (
        <group raycast={() => null}>
          <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[radius * 1.85, 0.011, 8, 96]} />
            <meshBasicMaterial
              color={baseColor}
              transparent
              opacity={0.88}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[radius * 2.25, 0.004, 8, 96]} />
            <meshBasicMaterial color="#f4f3ef" transparent opacity={0.22} />
          </mesh>
        </group>
      )}

      {/* Crisp billboard typography */}
      {shouldShowLabel && (
        <Billboard position={[0, radius + (isRoot ? 0.72 : 0.36), 0]}>
          <Text
            fontSize={isSelected || isHovered ? 0.25 : isRoot ? 0.26 : 0.175}
            color={isSelected || isHovered || isRoot ? "#f4f3ef" : "#d8d6cf"}
            fillOpacity={isSelected || isHovered ? 1 : isRoot ? 0.92 : 0.62}
            outlineWidth={0.018}
            outlineColor="#07080a"
            anchorX="center"
            anchorY="bottom"
            letterSpacing={0.025}
          >
            {node.name}
          </Text>
        </Billboard>
      )}
    </group>
  );
}
