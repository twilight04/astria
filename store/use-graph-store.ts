// store/use-graph-store.ts
"use client";

/**
 * Global interaction state for the visualiser. The graph itself is immutable
 * once loaded; everything else here is transient UI/HUD state.
 */

import { create } from "zustand";
import type {
  DependencyGraph,
  GraphNode,
  NodeCategory,
  ParseDiagnostic,
  ParseResult,
} from "@/types/graph";
import { applyRadialLayout } from "@/lib/parser/force-layout";

export type ViewMode = "dependencies" | "bloat";
export type GraphStatus = "idle" | "parsing" | "ready" | "error";

export interface GraphState {
  graph: DependencyGraph | null;
  nodeIndex: Record<string, GraphNode>;
  neighbours: Record<string, string[]>;
  diagnostics: ParseDiagnostic[];
  status: GraphStatus;
  error: string | null;
  sourceLabel: string | null;

  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  focusNodeId: string | null;
  focusTick: number;
  resetCameraTick: number;

  searchQuery: string;
  searchMatches: string[];
  viewMode: ViewMode;
  visibleCategories: Record<NodeCategory, boolean>;
  showLabels: boolean;

  loadGraph: (result: ParseResult, sourceLabel?: string | null) => void;
  setStatus: (status: GraphStatus) => void;
  setError: (message: string | null) => void;
  reset: () => void;

  selectNode: (id: string | null) => void;
  hoverNode: (id: string | null) => void;
  focusNode: (id: string | null) => void;
  triggerResetCamera: () => void;

  setSearchQuery: (query: string) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleCategory: (category: NodeCategory) => void;
  setShowLabels: (show: boolean) => void;
}

const ALL_CATEGORIES: NodeCategory[] = [
  "root",
  "production",
  "development",
  "peer",
  "optional",
];

function buildIndexes(graph: DependencyGraph) {
  const nodeIndex: Record<string, GraphNode> = {};
  for (const node of graph.nodes) nodeIndex[node.id] = node;

  const neighbours: Record<string, string[]> = {};
  for (const node of graph.nodes) neighbours[node.id] = [];
  for (const edge of graph.edges) {
    neighbours[edge.source]?.push(edge.target);
    neighbours[edge.target]?.push(edge.source);
  }

  return { nodeIndex, neighbours };
}

function matchNodes(
  nodeIndex: Record<string, GraphNode>,
  query: string,
): string[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  const matches: string[] = [];
  for (const node of Object.values(nodeIndex)) {
    if (node.name.toLowerCase().includes(trimmed)) matches.push(node.id);
  }
  return matches;
}

export const useGraphStore = create<GraphState>((set, get) => ({
  graph: null,
  nodeIndex: {},
  neighbours: {},
  diagnostics: [],
  status: "idle",
  error: null,
  sourceLabel: null,

  selectedNodeId: null,
  hoveredNodeId: null,
  focusNodeId: null,
  focusTick: 0,
  resetCameraTick: 0,

  searchQuery: "",
  searchMatches: [],
  viewMode: "dependencies",
  visibleCategories: {
    root: true,
    production: true,
    development: true,
    peer: true,
    optional: true,
  },
  showLabels: true,

  loadGraph: (result, sourceLabel = null) => {
    const laid = applyRadialLayout(result.graph);
    const { nodeIndex, neighbours } = buildIndexes(laid);
    set((state) => ({
      graph: laid,
      nodeIndex,
      neighbours,
      diagnostics: result.diagnostics,
      status: "ready",
      error: null,
      sourceLabel,
      selectedNodeId: null,
      hoveredNodeId: null,
      focusNodeId: null,
      resetCameraTick: state.resetCameraTick + 1,
      searchQuery: "",
      searchMatches: [],
    }));
  },

  setStatus: (status) => set({ status }),
  setError: (message) =>
    set({ error: message, status: message ? "error" : get().status }),

  reset: () =>
    set({
      graph: null,
      nodeIndex: {},
      neighbours: {},
      diagnostics: [],
      status: "idle",
      error: null,
      sourceLabel: null,
      selectedNodeId: null,
      hoveredNodeId: null,
      focusNodeId: null,
      searchQuery: "",
      searchMatches: [],
    }),

  selectNode: (id) => set({ selectedNodeId: id }),
  hoverNode: (id) => set({ hoveredNodeId: id }),
  focusNode: (id) =>
    set((state) => ({
      focusNodeId: id,
      selectedNodeId: id,
      focusTick: state.focusTick + 1,
    })),
  triggerResetCamera: () =>
    set((state) => ({
      focusNodeId: null,
      resetCameraTick: state.resetCameraTick + 1,
    })),

  setSearchQuery: (query) =>
    set((state) => ({
      searchQuery: query,
      searchMatches: matchNodes(state.nodeIndex, query),
    })),

  setViewMode: (mode) => set({ viewMode: mode }),

  toggleCategory: (category) =>
    set((state) => ({
      visibleCategories: {
        ...state.visibleCategories,
        [category]: !state.visibleCategories[category],
      },
    })),

  setShowLabels: (show) => set({ showLabels: show }),
}));

/** Categories currently switched on, as a Set for O(1) lookups in the canvas. */
export function selectActiveCategories(state: GraphState): Set<NodeCategory> {
  const active = new Set<NodeCategory>();
  for (const category of ALL_CATEGORIES) {
    if (state.visibleCategories[category]) active.add(category);
  }
  return active;
}
