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

/** Canonical shell radius shared by layout and the 3D orbital guide rings. */
export function shellRadius(depth: number): number {
  if (depth <= 0) return 0;
  return 3.4 + depth * 3.7;
}

/**
 * Fills `position` on every node. Pure — returns a new graph.
 * Root sits at the origin. Depth-N nodes sit on a gently oblate Fibonacci
 * sphere at `shellRadius(depth)` so orbital rings and constellation depth
 * read clearly in a widescreen viewport.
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
    const radius = shellRadius(depth);
    const count = ids.length;
    ids.forEach((id, i) => {
      // Midpoint distribution keeps nodes off the exact poles.
      const y = count === 1 ? 0 : 1 - ((i + 0.5) / count) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN * i + depth * 0.85;
      const jitter = 0.92 + hash(id) * 0.16;
      positionById.set(id, [
        Math.cos(theta) * r * radius * jitter,
        y * radius * jitter * 0.82,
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
