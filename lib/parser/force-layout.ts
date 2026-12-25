import type { DependencyGraph, GraphNode, NodeCategory } from "@/types/graph";

const CATEGORY_RANK: Record<NodeCategory, number> = {
  root: 0,
  production: 1,
  peer: 2,
  development: 3,
  optional: 4,
};

function hash(n: string): number {
  let h = 2166136261;
  for (let i = 0; i < n.length; i++) {
    h ^= n.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

/**
 * Canonical primary orbital ring radius, shared with `OrbitalRings` so the
 * equatorial reference tracks frame the constellation accurately.
 */
export function shellRadius(depth: number, directCount = 16): number {
  if (depth <= 0) return 0;
  const base = Math.max(6.4, Math.min(11.5, 4.8 + directCount * 0.24));
  if (depth === 1) return base;
  return base + (depth - 1) * 4.4;
}

/**
 * Hierarchical clustered orrery layout (pure, deterministic):
 *  - Root sits at the origin as the gravitational anchor.
 *  - Depth-1 packages are grouped by category and spaced evenly around an
 *    undulating equatorial orbit so neighbours never crowd or eclipse.
 *  - Depth-2+ transitive packages fan outward in crisp local satellite arcs
 *    around their parent package so cluster ownership reads at a glance.
 */
export function applyRadialLayout(graph: DependencyGraph): DependencyGraph {
  const nodeById = new Map<string, GraphNode>();
  for (const node of graph.nodes) nodeById.set(node.id, node);

  // Pick a deterministic primary parent for every non-root node (shallowest first).
  const parentOf = new Map<string, string>();
  const childrenOf = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const src = nodeById.get(edge.source);
    const tgt = nodeById.get(edge.target);
    if (!src || !tgt) continue;
    if (tgt.depth <= src.depth) continue;

    const existing = parentOf.get(tgt.id);
    if (!existing) {
      parentOf.set(tgt.id, src.id);
    } else {
      const prev = nodeById.get(existing);
      if (
        prev &&
        (src.depth < prev.depth ||
          (src.depth === prev.depth && src.id.localeCompare(prev.id) < 0))
      ) {
        parentOf.set(tgt.id, src.id);
      }
    }
  }

  for (const [childId, parentId] of parentOf) {
    const list = childrenOf.get(parentId) ?? [];
    list.push(childId);
    childrenOf.set(parentId, list);
  }

  // Sort every child list deterministically by category then descending weight.
  for (const list of childrenOf.values()) {
    list.sort((a, b) => {
      const na = nodeById.get(a);
      const nb = nodeById.get(b);
      if (!na || !nb) return a.localeCompare(b);
      const catDiff = CATEGORY_RANK[na.category] - CATEGORY_RANK[nb.category];
      if (catDiff !== 0) return catDiff;
      return nb.size - na.size || na.name.localeCompare(nb.name);
    });
  }

  const positionById = new Map<string, [number, number, number]>();
  const root = graph.nodes.find((n) => n.category === "root");
  if (root) positionById.set(root.id, [0, 0, 0]);

  const directNodes = graph.nodes
    .filter((n) => n.depth === 1)
    .sort((a, b) => {
      const catDiff = CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category];
      if (catDiff !== 0) return catDiff;
      return b.size - a.size || a.name.localeCompare(b.name);
    });

  const ringR = shellRadius(1, directNodes.length);
  const directAngle = new Map<string, number>();

  directNodes.forEach((node, idx) => {
    const count = Math.max(1, directNodes.length);
    const angle = (idx / count) * Math.PI * 2;
    directAngle.set(node.id, angle);

    // Gentle staggered radius & sinusoidal wave keep labels and spheres separated.
    const radialOffset = count > 8 ? (idx % 2 === 0 ? -0.45 : 0.72) : 0;
    const r = ringR + radialOffset;
    const y = Math.sin(idx * 1.65) * Math.min(2.15, 0.95 + count * 0.045);

    positionById.set(node.id, [Math.cos(angle) * r, y, Math.sin(angle) * r]);
  });

  // Place depth-2+ nodes breadth-first in outward satellite orbits around their parent.
  const maxDepth = graph.metadata.maxDepth;
  for (let depth = 2; depth <= maxDepth; depth++) {
    const levelNodes = graph.nodes
      .filter((n) => n.depth === depth)
      .sort((a, b) => a.name.localeCompare(b.name));

    const orphans: GraphNode[] = [];

    for (const parentId of childrenOf.keys()) {
      const parentNode = nodeById.get(parentId);
      const parentPos = positionById.get(parentId);
      if (!parentNode || !parentPos || parentNode.depth !== depth - 1) continue;

      const kids = (childrenOf.get(parentId) ?? [])
        .map((id) => nodeById.get(id))
        .filter((n): n is GraphNode => Boolean(n && n.depth === depth));
      if (kids.length === 0) continue;

      // Outward unit direction in XZ plane so satellite arcs fan away from the core.
      const outLen = Math.hypot(parentPos[0], parentPos[2]) || 1;
      const outX = parentPos[0] / outLen;
      const outZ = parentPos[2] / outLen;
      const baseAngle = Math.atan2(outZ, outX);

      const spread = Math.min(Math.PI * 1.35, 0.72 + (kids.length - 1) * 0.42);
      const satBaseRadius = depth === 2 ? 2.45 + kids.length * 0.14 : 1.75 + kids.length * 0.12;

      kids.forEach((kid, i) => {
        const frac = kids.length === 1 ? 0 : i / (kids.length - 1) - 0.5;
        const a = baseAngle + frac * spread;
        const r = satBaseRadius + (i % 2 === 1 && kids.length > 3 ? 0.55 : 0);
        const yOff =
          Math.sin(i * 1.9 + hash(kid.id) * 2.1) * (depth === 2 ? 0.95 : 0.6) +
          (kids.length > 1 ? frac * 0.45 : 0.25);

        positionById.set(kid.id, [
          parentPos[0] + Math.cos(a) * r,
          parentPos[1] + yOff,
          parentPos[2] + Math.sin(a) * r,
        ]);
      });
    }

    for (const node of levelNodes) {
      if (!positionById.has(node.id)) orphans.push(node);
    }

    if (orphans.length > 0) {
      const fallbackR = shellRadius(depth, directNodes.length);
      orphans.forEach((node, i) => {
        const angle = (i / orphans.length) * Math.PI * 2 + depth * 0.5;
        const y = Math.sin(i * 1.7) * 1.4;
        positionById.set(node.id, [
          Math.cos(angle) * fallbackR,
          y,
          Math.sin(angle) * fallbackR,
        ]);
      });
    }
  }

  // Ensure every node has a position fallback.
  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      position: positionById.get(n.id) ?? [0, 0, 0],
    })),
  };
}
