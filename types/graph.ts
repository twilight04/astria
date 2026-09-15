// types/graph.ts
/**
 * Core domain types for Depverse 3D.
 *
 * Design contract:
 *  - Node ids are canonical and deterministic (the package name). The same
 *    manifest must always produce byte-identical graphs, otherwise the force
 *    layout will "jump" between renders and the camera focus animations break.
 *  - Everything here is plain, serialisable data. Derived lookups (indexes,
 *    adjacency) live in the store, never on the graph itself.
 */

/** How a package is consumed by its parent. */
export type NodeCategory =
  | "root"
  | "production"
  | "development"
  | "peer"
  | "optional";

/** Relationship kind carried by an edge. Mirrors `NodeCategory` minus `root`. */
export type EdgeKind = "production" | "development" | "peer" | "optional";

/** Classification of a raw semver-ish specifier. */
export type VersionSpecKind =
  | "exact"
  | "caret"
  | "tilde"
  | "range"
  | "wildcard"
  | "git"
  | "url"
  | "file"
  | "workspace"
  | "alias"
  | "unknown";

export interface VersionSpec {
  /** The raw string exactly as declared in the manifest. */
  raw: string;
  kind: VersionSpecKind;
  /** Best-effort concrete version when the spec pins one, e.g. `"18.2.0"`. */
  base: string | null;
  /** For `npm:alias@1.2.3` specs, the real package being installed. */
  aliasOf: string | null;
}

export interface GraphNode {
  /** Canonical id — the package name, e.g. `"@react-three/fiber"`. */
  id: string;
  name: string;
  /** Declared specifier, e.g. `"^18.2.0"`. */
  version: string;
  versionKind: VersionSpecKind;
  category: NodeCategory;
  /** Distance from the root manifest. Root = 0, direct deps = 1. */
  depth: number;
  /** Estimated unpacked install footprint, in bytes. */
  size: number;
  /** Number of outgoing edges. */
  dependencyCount: number;
  /** 0..1 log-normalised footprint score driving the bloat heatmap. */
  bloat: number;
  /** True when declared directly by the root manifest. */
  isDirect: boolean;
  license: string | null;
  description: string | null;
  homepage: string | null;
  repository: string | null;
  /** Populated by the force layout, in graph space. Null until simulated. */
  position: [number, number, number] | null;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  /** The specifier that produced this edge, e.g. `"^7.0.0"`. */
  versionRange: string;
  /** Layout/visual weight — thicker lines for heavier targets. */
  weight: number;
}

export interface GraphMetadata {
  source: "package-json" | "github";
  /** e.g. `"facebook/react"` for GitHub-sourced graphs. */
  sourceRef: string | null;
  name: string;
  version: string;
  parsedAt: number;
  totalNodes: number;
  totalEdges: number;
  totalSize: number;
  maxDepth: number;
  licenseBreakdown: Record<string, number>;
}

export interface DependencyGraph {
  id: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  metadata: GraphMetadata;
}

export type DiagnosticSeverity = "info" | "warning" | "error";

export interface ParseDiagnostic {
  severity: DiagnosticSeverity;
  /** Stable machine-readable code, e.g. `"duplicate-dependency"`. */
  code: string;
  message: string;
  /** Dotted path into the manifest, e.g. `"dependencies.react"`. */
  path?: string;
}

export interface ParseResult {
  graph: DependencyGraph;
  diagnostics: ParseDiagnostic[];
}
