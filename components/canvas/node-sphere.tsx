"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, Mesh, MeshStandardMaterial, SpriteMaterial } from "three";
import type { GraphNode } from "@/types/graph";
import { useGraphStore } from "@/store/use-graph-store";
import { bloatColor, CATEGORY_META } from "@/lib/theme";
import { NodeShell } from "@/components/canvas/node-shell";
import { buildLabelTexture } from "@/components/canvas/label-sprite";

interface Props {
  node: GraphNode;
  dimmed: boolean;
  isNeighborOfActive: boolean;
  isSearchMatch: boolean;
  hasActiveSearch: boolean;
}

export function NodeSphere({
  node,
  dimmed,
  isNeighborOfActive,
  isSearchMatch,
  hasActiveSearch,
}: Props) {
  const coreRef = useRef<Mesh>(null);
  const coreMatRef = useRef<MeshStandardMaterial>(null);
  const ringRef = useRef<Mesh>(null);
  const gyroRef = useRef<Group>(null);
  const labelMatRef = useRef<SpriteMaterial>(null);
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

  const baseColorHex = useMemo(() => {
    if (viewMode === "bloat" && !isRoot) {
      return bloatColor(node.bloat);
    }
    return CATEGORY_META[node.category].color;
  }, [viewMode, isRoot, node.bloat, node.category]);

  const baseColor = useMemo(() => new THREE.Color(baseColorHex), [baseColorHex]);
  const dimColor = useMemo(
    () => new THREE.Color(CATEGORY_META[node.category].dimColor),
    [node.category],
  );

  const effectiveDimmed =
    dimmed || (hasActiveSearch && !isSearchMatch && !isSelected);

  const radius = isRoot
    ? 0.92
    : node.isDirect
      ? 0.28 + node.bloat * 0.42
      : 0.16 + node.bloat * 0.26;

  // Build crisp Retina pill label texture once per identity/category color.
  const labelSprite = useMemo(
    () =>
      buildLabelTexture({
        text: node.name,
        accentColor: baseColorHex,
        isRoot,
        isDirect: node.isDirect,
        withBadge: true,
      }),
    [node.name, baseColorHex, isRoot, node.isDirect],
  );

  useEffect(() => {
    return () => {
      labelSprite.texture.dispose();
    };
  }, [labelSprite]);

  // Smooth target opacity for the pill label.
  const targetLabelOpacity = isSelected || isHovered || isSearchMatch
    ? 1
    : isNeighborOfActive
      ? 0.92
      : effectiveDimmed
        ? 0.08
        : showLabels
          ? isRoot
            ? 0.94
            : node.isDirect
              ? 0.68
              : 0
          : 0;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-7 * dt);

    // Smooth scale damping
    if (coreRef.current) {
      const targetScale = isSelected
        ? 1.24
        : isHovered
          ? 1.18
          : isSearchMatch
            ? 1.14
            : isNeighborOfActive
              ? 1.05
              : effectiveDimmed
                ? 0.86
                : 1;
      const s = coreRef.current.scale;
      const next = s.x + (targetScale - s.x) * k;
      s.set(next, next, next);
    }

    // Smooth emissive & mineral color transition
    if (coreMatRef.current) {
      const targetEmissive = isSelected
        ? 1.25
        : isHovered
          ? 1.0
          : isSearchMatch
            ? 1.05
            : isNeighborOfActive
              ? 0.56
              : effectiveDimmed
                ? 0.04
                : isRoot
                  ? 0.68
                  : 0.34;
      coreMatRef.current.emissiveIntensity +=
        (targetEmissive - coreMatRef.current.emissiveIntensity) * k;
      const targetCol = effectiveDimmed ? dimColor : baseColor;
      coreMatRef.current.color.lerp(targetCol, k);
      coreMatRef.current.emissive.lerp(targetCol, k);
    }

    // Smooth label fade (like optical glass)
    if (labelMatRef.current) {
      labelMatRef.current.opacity +=
        (targetLabelOpacity - labelMatRef.current.opacity) * (1 - Math.exp(-6.5 * dt));
    }

    // Gentle idle rotation on active reticle & root astrolabe
    if (ringRef.current && isSelected) {
      ringRef.current.rotation.z += dt * 0.42;
      ringRef.current.rotation.x =
        Math.PI / 2.6 + Math.sin(state.clock.elapsedTime * 0.5) * 0.16;
    }
    if (gyroRef.current && isRoot) {
      gyroRef.current.rotation.y += dt * 0.12;
      gyroRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.28) * 0.09;
    }
  });

  const [x, y, z] = node.position ?? [0, 0, 0];

  return (
    <group position={[x, y, z]}>
      {/* Restrained optical Fresnel rim */}
      {!effectiveDimmed && (
        <NodeShell
          radius={radius}
          color={baseColorHex}
          intensity={
            isSelected
              ? 0.95
              : isHovered
                ? 0.82
                : isNeighborOfActive
                  ? 0.62
                  : isRoot
                    ? 0.72
                    : 0.42
          }
          scaleFactor={isRoot ? 1.56 : 1.72}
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
          ref={coreMatRef}
          color={baseColorHex}
          emissive={baseColorHex}
          emissiveIntensity={isRoot ? 0.68 : 0.34}
          roughness={isRoot ? 0.22 : 0.34}
          metalness={isRoot ? 0.74 : 0.46}
          toneMapped={!isSelected && !isRoot}
        />
      </mesh>

      {/* Root astrolabe gyro rings */}
      {isRoot && (
        <group ref={gyroRef} raycast={() => null}>
          <mesh rotation={[Math.PI / 2.25, 0.22, 0]}>
            <torusGeometry args={[radius * 1.54, 0.009, 8, 96]} />
            <meshBasicMaterial
              color="#e2b872"
              transparent
              opacity={effectiveDimmed ? 0.09 : 0.44}
            />
          </mesh>
          <mesh rotation={[Math.PI / 3.4, -0.5, 0.6]}>
            <torusGeometry args={[radius * 1.92, 0.0055, 8, 96]} />
            <meshBasicMaterial
              color="#f4f3ef"
              transparent
              opacity={effectiveDimmed ? 0.05 : 0.2}
            />
          </mesh>
        </group>
      )}

      {/* Search match halo ring */}
      {isSearchMatch && !isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[radius * 1.65, 0.013, 8, 64]} />
          <meshBasicMaterial color="#e2b872" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Selection precision reticle */}
      {isSelected && (
        <group raycast={() => null}>
          <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[radius * 1.85, 0.012, 8, 96]} />
            <meshBasicMaterial
              color={baseColorHex}
              transparent
              opacity={0.92}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[radius * 2.25, 0.0045, 8, 96]} />
            <meshBasicMaterial color="#f4f3ef" transparent opacity={0.24} />
          </mesh>
        </group>
      )}

      {/* Crisp Retina pill label with damped optical fade */}
      <sprite
        position={[0, radius + (isRoot ? 0.68 : 0.44), 0]}
        scale={[
          labelSprite.baseHeight * labelSprite.aspect,
          labelSprite.baseHeight,
          1,
        ]}
        raycast={() => null}
      >
        <spriteMaterial
          ref={labelMatRef}
          map={labelSprite.texture}
          transparent
          opacity={targetLabelOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}
