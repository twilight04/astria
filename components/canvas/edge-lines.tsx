"use client";

import { useGraphStore } from "@/store/use-graph-store";
import type { GraphEdge, GraphNode } from "@/types/graph";

interface Props {
  edges: GraphEdge[];
  nodeById: Map<string, GraphNode>;
}

export function EdgeLines({ edges, nodeById }: Props) {
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const active = hoveredNodeId ?? selectedNodeId;

  return (
    <group>
      {edges.map((edge) => {
        const a = nodeById.get(edge.source);
        const b = nodeById.get(edge.target);
        if (!a?.position || !b?.position) return null;

        const isActive = active === edge.source || active === edge.target;
        const dim = active !== null && !isActive;

        const mid: [number, number, number] = [
          (a.position[0] + b.position[0]) / 2,
          (a.position[1] + b.position[1]) / 2,
          (a.position[2] + b.position[2]) / 2,
        ];
        const len = Math.hypot(
          b.position[0] - a.position[0],
          b.position[1] - a.position[1],
          b.position[2] - a.position[2],
        );

        // Orient the cylinder (default +Y) between the two nodes.
        const dir: [number, number, number] = [
          b.position[0] - a.position[0],
          b.position[1] - a.position[1],
          b.position[2] - a.position[2],
        ];
        const up: [number, number, number] = [0, 1, 0];
        const axis: [number, number, number] = [
          up[1] * dir[2] - up[2] * dir[1],
          up[2] * dir[0] - up[0] * dir[2],
          up[0] * dir[1] - up[1] * dir[0],
        ];
        const axisLen = Math.hypot(...axis) || 1;
        const angle = Math.acos(
          Math.max(
            -1,
            Math.min(
              1,
              (up[0] * dir[0] + up[1] * dir[1] + up[2] * dir[2]) / len,
            ),
          ),
        );
        const normalised: [number, number, number] = [
          axis[0] / axisLen,
          axis[1] / axisLen,
          axis[2] / axisLen,
        ];

        const opacity = dim ? 0.03 : isActive ? 0.9 : 0.22;
        const color = isActive ? "#22d3ee" : "#334155";

        return (
          <mesh
            key={edge.id}
            position={mid}
            rotation={[
              normalised[0] * angle,
              normalised[1] * angle,
              normalised[2] * angle,
            ]}
          >
            <cylinderGeometry
              args={[0.012 * edge.weight, 0.012 * edge.weight, len, 6, 1, true]}
            />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={opacity}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
