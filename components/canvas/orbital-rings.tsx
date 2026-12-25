"use client";

import { useMemo } from "react";
import { Line, Text } from "@react-three/drei";
import { shellRadius } from "@/lib/parser/force-layout";

interface Props {
  maxDepth: number;
}

function circlePoints(radius: number, segments = 128): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    pts.push([Math.cos(angle) * radius, 0, Math.sin(angle) * radius]);
  }
  return pts;
}

/**
 * Astronomical orrery reference rings aligned exactly to each dependency depth
 * shell. Gives immediate spatial grounding and editorial precision.
 */
export function OrbitalRings({ maxDepth }: Props) {
  const depths = useMemo(() => {
    const capped = Math.max(1, Math.min(maxDepth, 6));
    return Array.from({ length: capped }, (_, i) => i + 1);
  }, [maxDepth]);

  const outerRadius = useMemo(
    () => shellRadius(Math.max(1, Math.min(maxDepth, 6))) + 1.8,
    [maxDepth],
  );

  const rings = useMemo(
    () =>
      depths.map((depth) => {
        const radius = shellRadius(depth);
        return {
          depth,
          radius,
          points: circlePoints(radius, 128),
        };
      }),
    [depths],
  );

  const cardinalAxes = useMemo<[number, number, number][][]>(
    () => [
      [
        [-outerRadius, 0, 0],
        [outerRadius, 0, 0],
      ],
      [
        [0, 0, -outerRadius],
        [0, 0, outerRadius],
      ],
    ],
    [outerRadius],
  );

  const tickMarks = useMemo<[number, number, number][][]>(() => {
    const ticks: [number, number, number][][] = [];
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const major = i % 9 === 0;
      const inner = outerRadius - (major ? 0.55 : 0.25);
      const outer = outerRadius + (major ? 0.2 : 0);
      ticks.push([
        [Math.cos(angle) * inner, 0, Math.sin(angle) * inner],
        [Math.cos(angle) * outer, 0, Math.sin(angle) * outer],
      ]);
    }
    return ticks;
  }, [outerRadius]);

  return (
    <group>
      {/* Subtle equatorial depth shells */}
      {rings.map(({ depth, radius, points }) => (
        <group key={depth}>
          <Line
            points={points}
            color="#f4f3ef"
            opacity={depth === 1 ? 0.11 : 0.065}
            transparent
            lineWidth={0.75}
            depthWrite={false}
          />
          <Text
            position={[radius + 0.05, 0.06, 0.42]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.22}
            color="#f4f3ef"
            fillOpacity={0.28}
            letterSpacing={0.14}
            anchorX="left"
            anchorY="middle"
          >
            {`D${depth}`}
          </Text>
        </group>
      ))}

      {/* Faint outer reticle ring */}
      <Line
        points={circlePoints(outerRadius, 160)}
        color="#f4f3ef"
        opacity={0.045}
        transparent
        lineWidth={0.6}
        depthWrite={false}
      />

      {/* Cardinal crosshair axes */}
      {cardinalAxes.map((axis, idx) => (
        <Line
          key={idx}
          points={axis}
          color="#f4f3ef"
          opacity={0.04}
          transparent
          lineWidth={0.5}
          depthWrite={false}
        />
      ))}

      {/* Degree tick marks along outer compass */}
      {tickMarks.map((tick, idx) => (
        <Line
          key={idx}
          points={tick}
          color="#f4f3ef"
          opacity={idx % 9 === 0 ? 0.14 : 0.05}
          transparent
          lineWidth={0.6}
          depthWrite={false}
        />
      ))}
    </group>
  );
}
