// lib/parser/force-layout.ts
import type { DependencyGraph } from "@/types/graph";

const GOLDEN = Math.PI * (3 - Math.sqrt(5)); // ~2.39996

function hash(n: string): number {
  let h = 2166136261;
  for (let i = 0; i < n.length; i++) {
    h ^= n.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

/**
 * Fills `position` on every node. Pure — returns a new graph.
 * Root at origin. Depth-N nodes distributed on a Fibonacci sphere
 * of radius `4 + depth * 3.5`, jittered by name hash so no two
 * packages overlap when depth counts are low.
 */
export function applyRadialLayout(graph: DependencyGraph): DependencyGraph {
  const byDepth = new Map<number, string[]>();
  for (const node of graph.nodes) {
    const bucket = byDepth.get(node.depth) ?? [];
    bucket.push(node.id);
    byDepth.set(node.depth, bucket);
  }

  const positionById = new Map<string, [number, number, number]>();
  for (const [depth, ids] of byDepth) {
    if (depth === 0) {
      for (const id of ids) positionById.set(id, [0, 0, 0]);
      continue;
    }
    const radius = 4 + depth * 3.5;
    const count = ids.length;
    ids.forEach((id, i) => {
      const y = 1 - (i / Math.max(1, count - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN * i;
      const jitter = 0.85 + hash(id) * 0.3;
      positionById.set(id, [
        Math.cos(theta) * r * radius * jitter,
        y * radius * jitter,
        Math.sin(theta) * r * radius * jitter,
      ]);
    });
  }

  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      position: positionById.get(n.id) ?? [0, 0, 0],
    })),
  };
}
