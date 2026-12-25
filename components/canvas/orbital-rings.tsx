"use client";

import { useMemo } from "react";
import { Line, Text } from "@react-three/drei";
import { shellRadius } from "@/lib/parser/force-layout";

interface Props {
  maxDepth: number;
  directCount: number;
}

function circlePoints(radius: number, segments = 144): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    pts.push([Math.cos(angle) * radius, 0, Math.sin(angle) * radius]);
  }
  return pts;
}

/**
 * Quiet equatorial orrery reference rings synced to the clustered layout.
 */
export function OrbitalRings({ maxDepth, directCount }: Props) {
  const primaryR = useMemo(
    () => shellRadius(1, directCount),
    [directCount],
  );
  const outerR = useMemo(
    () => shellRadius(Math.max(1, Math.min(maxDepth, 4)), directCount) + 2.2,
    [maxDepth, directCount],
  );

  const rings = useMemo(() => {
    const list: Array<{ label: string; radius: number; opacity: number; points: [number, number, number][] }> = [
      {
        label: "D1",
        radius: primaryR,
        opacity: 0.14,
        points: circlePoints(primaryR),
      },
    ];
    if (maxDepth >= 2) {
      const r2 = shellRadius(2, directCount);
      list.push({
        label: "D2",
        radius: r2,
        opacity: 0.06,
        points: circlePoints(r2),
      });
    }
    return list;
  }, [primaryR, maxDepth, directCount]);

  const cardinalAxes = useMemo<[number, number, number][][]>(
    () => [
      [
        [-outerR, 0, 0],
        [outerR, 0, 0],
      ],
      [
        [0, 0, -outerR],
        [0, 0, outerR],
      ],
    ],
    [outerR],
  );

  const ticks = useMemo<[number, number, number][][]>(() => {
    const arr: [number, number, number][][] = [];
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      const major = i % 12 === 0;
      const inner = outerR - (major ? 0.65 : 0.28);
      const outer = outerR + (major ? 0.2 : 0);
      arr.push([
        [Math.cos(angle) * inner, 0, Math.sin(angle) * inner],
        [Math.cos(angle) * outer, 0, Math.sin(angle) * outer],
      ]);
    }
    return arr;
  }, [outerR]);

  return (
    <group>
      {rings.map((ring) => (
        <group key={ring.label}>
          <Line
            points={ring.points}
            color="#f4f3ef"
            opacity={ring.opacity}
            transparent
            lineWidth={0.75}
            depthWrite={false}
          />
          <Text
            position={[ring.radius + 0.18, 0.02, 0.45]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.24}
            color="#e2b872"
            fillOpacity={0.42}
            letterSpacing={0.14}
            anchorX="left"
            anchorY="middle"
          >
            {ring.label}
          </Text>
        </group>
      ))}

      {/* Inner anchor reticle around root */}
      <Line
        points={circlePoints(2.2, 96)}
        color="#e2b872"
        opacity={0.12}
        transparent
        lineWidth={0.6}
        depthWrite={false}
      />

      {/* Outer compass perimeter */}
      <Line
        points={circlePoints(outerR, 160)}
        color="#f4f3ef"
        opacity={0.045}
        transparent
        lineWidth={0.6}
        depthWrite={false}
      />

      {cardinalAxes.map((axis, idx) => (
        <Line
          key={idx}
          points={axis}
          color="#f4f3ef"
          opacity={0.035}
          transparent
          lineWidth={0.5}
          depthWrite={false}
        />
      ))}

      {ticks.map((tick, idx) => (
        <Line
          key={idx}
          points={tick}
          color="#f4f3ef"
          opacity={idx % 12 === 0 ? 0.14 : 0.05}
          transparent
          lineWidth={0.6}
          depthWrite={false}
        />
      ))}
    </group>
  );
}
