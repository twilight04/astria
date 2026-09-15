// lib/parser/package-parser.ts
/**
 * Transforms a raw `package.json` (plus an optional pre-fetched transitive
 * manifest map) into a render-ready `DependencyGraph`.
 *
 * The parser is deliberately synchronous and pure. Anything that needs the
 * network — resolving transitives, fetching real unpacked sizes — happens
 * upstream in `github-fetcher.ts` and is injected via `ParseOptions`.
 */

import type {
  DependencyGraph,
  EdgeKind,
  GraphEdge,
  GraphNode,
  NodeCategory,
  ParseDiagnostic,
  ParseResult,
} from "@/types/graph";
import { classifyVersionSpec } from "@/lib/parser/version-spec";

/* -------------------------------------------------------------------------- */
/* Manifest shape                                                             */
/* -------------------------------------------------------------------------- */

export interface MinimalManifest {
  name?: string;
  version?: string;
  description?: string;
  license?: string | { type?: string };
  licenses?: Array<{ type?: string }>;
  homepage?: string;
  repository?: string | { url?: string };
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  bundledDependencies?: string[] | boolean;
  bundleDependencies?: string[] | boolean;
}

export interface ParseOptions {
  source?: "package-json" | "github";
  sourceRef?: string | null;
  /** Pre-fetched manifests keyed by package name, used to walk transitives. */
  transitiveMap?: Record<string, MinimalManifest | undefined>;
  /** Hard stop for transitive traversal. Defaults to 4. */
  maxDepth?: number;
  /** Safety valve against pathological dependency trees. Defaults to 3000. */
  maxNodes?: number;
  include?: {
    production?: boolean;
    development?: boolean;
    peer?: boolean;
    optional?: boolean;
  };
  /** Overrides for real unpacked sizes, in bytes, keyed by package name. */
  sizeOverrides?: Record<string, number>;
  licenseOverrides?: Record<string, string>;
}

const DEFAULT_OPTIONS: Required<
  Pick<ParseOptions, "maxDepth" | "maxNodes" | "include">
> = {
  maxDepth: 4,
  maxNodes: 3000,
  include: { production: true, development: true, peer: true, optional: true },
};

const ROOT_FALLBACK_NAME = "untitled-package";

/* -------------------------------------------------------------------------- */
/* Size model                                                                 */
/* -------------------------------------------------------------------------- */

const KB = 1024;
const MB = 1024 * KB;

/** Hand-tuned unpacked footprints for the packages that dominate real trees. */
const HEAVY_PACKAGES: Record<string, number> = {
  "aws-sdk": 62 * MB,
  "@aws-sdk/client-s3": 12 * MB,
  googleapis: 70 * MB,
  electron: 180 * MB,
  puppeteer: 60 * MB,
  playwright: 40 * MB,
  cypress: 55 * MB,
  prisma: 30 * MB,
  "@prisma/client": 30 * MB,
  next: 30 * MB,
  antd: 28 * MB,
  "monaco-editor": 25 * MB,
  "react-scripts": 24 * MB,
  typescript: 22 * MB,
  sharp: 20 * MB,
  "@mui/material": 20 * MB,
  "@storybook/react": 18 * MB,
  echarts: 14 * MB,
  firebase: 12 * MB,
  esbuild: 9 * MB,
  jest: 9 * MB,
  d3: 8 * MB,
  "@angular/core": 8 * MB,
  vite: 7 * MB,
  mongoose: 7 * MB,
  three: 6.5 * MB,
  tailwindcss: 6 * MB,
  rxjs: 5.6 * MB,
  webpack: 5.5 * MB,
  "react-dom": 5 * MB,
  "webpack-dev-server": 5 * MB,
  lodash: 4.8 * MB,
  sass: 4.5 * MB,
  "@babel/core": 4.2 * MB,
  moment: 4.2 * MB,
  vue: 4 * MB,
  "framer-motion": 3.5 * MB,
  rollup: 3 * MB,
  "@react-three/fiber": 1.8 * MB,
  zustand: 1.2 * MB,
  react: 300 * KB,
};

const BASE_SIZE: Record<Exclude<NodeCategory, "root">, number> = {
  production: 180 * KB,
  development: 420 * KB,
  peer: 90 * KB,
  optional: 140 * KB,
};

/** Deterministic FNV-1a. Keeps estimated sizes stable across reloads. */
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function estimatePackageSize(
  name: string,
  category: Exclude<NodeCategory, "root">,
  overrides?: Record<string, number>,
): number {
  const override = overrides?.[name];
  if (typeof override === "number" && Number.isFinite(override))
    return override;

  const known = HEAVY_PACKAGES[name];
  if (known) return known;

  const base = BASE_SIZE[category];
  const jitter = 0.5 + ((hashString(name) % 1000) / 1000) * 2; // 0.5x .. 2.5x
  const scopePenalty = name.startsWith("@") ? 1.35 : 1;
  return Math.round(base * jitter * scopePenalty);
}

/* -------------------------------------------------------------------------- */
/* Input coercion                                                             */
/* -------------------------------------------------------------------------- */

function stripJsonComments(input: string): string {
  let out = "";
  let inString = false;
  let inLine = false;
  let inBlock = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inLine) {
      if (char === "\n") {
        inLine = false;
        out += char;
      }
      continue;
    }
    if (inBlock) {
      if (char === "*" && next === "/") {
        inBlock = false;
        i += 1;
      }
      continue;
    }
    if (inString) {
      out += char;
      if (char === "\\") {
        out += next ?? "";
        i += 1;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      out += char;
      continue;
    }
    if (char === "/" && next === "/") {
      inLine = true;
      i += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      inBlock = true;
      i += 1;
      continue;
    }
    out += char;
  }
  return out;
}

interface CoerceResult {
  manifest: MinimalManifest | null;
  diagnostics: ParseDiagnostic[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function coerceDependencyBlock(
  value: unknown,
  path: string,
  diagnostics: ParseDiagnostic[],
): Record<string, string> {
  if (value === undefined) return {};
  if (!isRecord(value)) {
    diagnostics.push({
      severity: "warning",
      code: "invalid-dependency-block",
      message: `Expected an object at "${path}" but found ${Array.isArray(value) ? "an array" : typeof value}. Block ignored.`,
      path,
    });
    return {};
  }

  const out: Record<string, string> = {};
  for (const [name, spec] of Object.entries(value)) {
    if (typeof spec === "string") {
      out[name] = spec;
    } else {
      diagnostics.push({
        severity: "warning",
        code: "invalid-dependency-spec",
        message: `Dependency "${name}" has a non-string specifier. Coerced to "*".`,
        path: `${path}.${name}`,
      });
      out[name] = "*";
    }
  }
  return out;
}

function coerceManifest(raw: unknown): CoerceResult {
  const diagnostics: ParseDiagnostic[] = [];

  if (!isRecord(raw)) {
    return {
      manifest: null,
      diagnostics: [
        {
          severity: "error",
          code: "not-an-object",
          message: "The manifest root must be a JSON object.",
        },
      ],
    };
  }

  const manifest: MinimalManifest = {
    name: typeof raw.name === "string" ? raw.name : undefined,
    version: typeof raw.version === "string" ? raw.version : undefined,
    description:
      typeof raw.description === "string" ? raw.description : undefined,
    homepage: typeof raw.homepage === "string" ? raw.homepage : undefined,
    license:
      typeof raw.license === "string" || isRecord(raw.license)
        ? (raw.license as MinimalManifest["license"])
        : undefined,
    licenses: Array.isArray(raw.licenses)
      ? (raw.licenses as MinimalManifest["licenses"])
      : undefined,
    repository:
      typeof raw.repository === "string" || isRecord(raw.repository)
        ? (raw.repository as MinimalManifest["repository"])
        : undefined,
    dependencies: coerceDependencyBlock(
      raw.dependencies,
      "dependencies",
      diagnostics,
    ),
    devDependencies: coerceDependencyBlock(
      raw.devDependencies,
      "devDependencies",
      diagnostics,
    ),
    peerDependencies: coerceDependencyBlock(
      raw.peerDependencies,
      "peerDependencies",
      diagnostics,
    ),
    optionalDependencies: coerceDependencyBlock(
      raw.optionalDependencies,
      "optionalDependencies",
      diagnostics,
    ),
  };

  return { manifest, diagnostics };
}

function parseRawInput(input: string | MinimalManifest): CoerceResult {
  if (typeof input !== "string") {
    return { manifest: input, diagnostics: [] };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      manifest: null,
      diagnostics: [
        {
          severity: "error",
          code: "empty-input",
          message: "No package.json content provided.",
        },
      ],
    };
  }

  try {
    return coerceManifest(JSON.parse(trimmed));
  } catch {
    // Second chance: strip comments and trailing commas, then retry.
    try {
      const lenient = stripJsonComments(trimmed).replace(/,\s*([}\]])/g, "$1");
      return coerceManifest(JSON.parse(lenient));
    } catch (error) {
      return {
        manifest: null,
        diagnostics: [
          {
            severity: "error",
            code: "invalid-json",
            message: `Could not parse package.json: ${
              error instanceof Error ? error.message : "unknown syntax error"
            }`,
          },
        ],
      };
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Metadata helpers                                                           */
/* -------------------------------------------------------------------------- */

function normaliseLicense(
  manifest: MinimalManifest | undefined,
): string | null {
  if (!manifest) return null;
  const { license, licenses } = manifest;
  if (typeof license === "string") return license;
  if (
    license &&
    typeof license === "object" &&
    typeof license.type === "string"
  ) {
    return license.type;
  }
  if (Array.isArray(licenses) && licenses.length > 0) {
    const first = licenses[0];
    if (first && typeof first.type === "string") return first.type;
  }
  return null;
}

function normaliseRepository(
  repository: MinimalManifest["repository"],
): string | null {
  const raw = typeof repository === "string" ? repository : repository?.url;
  if (typeof raw !== "string") return null;
  return raw
    .replace(/^git\+/, "")
    .replace(/^git:\/\//, "https://")
    .replace(/\.git$/, "")
    .trim();
}

/* -------------------------------------------------------------------------- */
/* Graph construction                                                         */
/* -------------------------------------------------------------------------- */

interface PendingEdge {
  source: string;
  target: string;
  kind: EdgeKind;
  versionRange: string;
}

interface QueueEntry {
  name: string;
  spec: string;
  kind: EdgeKind;
  category: NodeCategory;
  depth: number;
  parent: string;
}

const CATEGORY_PRECEDENCE: Record<NodeCategory, number> = {
  root: 0,
  production: 4,
  optional: 3,
  peer: 2,
  development: 1,
};

/**
 * Walks the manifest breadth-first, producing nodes and edges.
 * BFS guarantees the first time we see a package is its shallowest depth.
 */
function buildGraph(
  root: MinimalManifest,
  options: ParseOptions,
  diagnostics: ParseDiagnostic[],
): DependencyGraph {
  const include = { ...DEFAULT_OPTIONS.include, ...options.include };
  const maxDepthLimit = options.maxDepth ?? DEFAULT_OPTIONS.maxDepth;
  const maxNodes = options.maxNodes ?? DEFAULT_OPTIONS.maxNodes;
  const sizeOverrides = options.sizeOverrides;
  const licenseOverrides = options.licenseOverrides ?? {};

  const rootName = root.name?.trim() || ROOT_FALLBACK_NAME;
  const rootVersion = root.version?.trim() || "0.0.0";

  const nodes = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  const pendingEdges: PendingEdge[] = [];
  const seenEdges = new Set<string>();

  const rootNode: GraphNode = {
    id: rootName,
    name: rootName,
    version: rootVersion,
    versionKind: "exact",
    category: "root",
    depth: 0,
    size: 0,
    dependencyCount: 0,
    bloat: 0,
    isDirect: false,
    license: normaliseLicense(root),
    description: root.description ?? null,
    homepage: root.homepage ?? null,
    repository: normaliseRepository(root.repository),
    position: null,
  };
  nodes.set(rootNode.id, rootNode);

  const queue: QueueEntry[] = [];
  const declared = new Map<string, NodeCategory>();

  const pushBlock = (
    block: Record<string, string> | undefined,
    kind: EdgeKind,
    category: NodeCategory,
    enabled: boolean,
    path: string,
  ) => {
    if (!enabled || !block) return;
    for (const [name, spec] of Object.entries(block)) {
      if (!name || name === rootName) continue;

      const existing = declared.get(name);
      if (existing) {
        if (CATEGORY_PRECEDENCE[category] > CATEGORY_PRECEDENCE[existing]) {
          declared.set(name, category);
        }
        diagnostics.push({
          severity: "info",
          code: "duplicate-dependency",
          message: `"${name}" is declared in multiple dependency blocks. Kept as "${declared.get(name)}".`,
          path: `${path}.${name}`,
        });
        continue;
      }

      declared.set(name, category);
      queue.push({
        name,
        spec,
        kind,
        category,
        depth: 1,
        parent: rootNode.id,
      });
    }
  };

  pushBlock(
    root.dependencies,
    "production",
    "production",
    include.production ?? true,
    "dependencies",
  );
  pushBlock(
    root.optionalDependencies,
    "optional",
    "optional",
    include.optional ?? true,
    "optionalDependencies",
  );
  pushBlock(
    root.peerDependencies,
    "peer",
    "peer",
    include.peer ?? true,
    "peerDependencies",
  );
  pushBlock(
    root.devDependencies,
    "development",
    "development",
    include.development ?? true,
    "devDependencies",
  );

  let cursor = 0;
  while (cursor < queue.length) {
    const entry = queue[cursor];
    cursor += 1;

    const existingNode = nodes.get(entry.name);
    if (existingNode) {
      // Already materialised at a shallower depth — just record the edge.
      if (entry.depth <= existingNode.depth) existingNode.depth = entry.depth;
      recordEdge(
        pendingEdges,
        seenEdges,
        entry.parent,
        entry.name,
        entry.kind,
        entry.spec,
      );
      continue;
    }

    if (nodes.size >= maxNodes) {
      diagnostics.push({
        severity: "warning",
        code: "node-cap-reached",
        message: `Stopped traversal at ${maxNodes} nodes. The tree may be incomplete.`,
      });
      break;
    }

    const spec = classifyVersionSpec(entry.spec);
    const node: GraphNode = {
      id: entry.name,
      name: entry.name,
      version: entry.spec,
      versionKind: spec.kind,
      category: entry.category,
      depth: entry.depth,
      size: estimatePackageSize(
        entry.name,
        categoryToBase(entry.category),
        sizeOverrides,
      ),
      dependencyCount: 0,
      bloat: 0,
      isDirect: entry.depth === 1,
      license: licenseOverrides[entry.name] ?? null,
      description: null,
      homepage: null,
      repository: null,
      position: null,
    };
    nodes.set(node.id, node);
    recordEdge(
      pendingEdges,
      seenEdges,
      entry.parent,
      entry.name,
      entry.kind,
      entry.spec,
    );

    // Enrich from the transitive map when we have it.
    const manifest = options.transitiveMap?.[entry.name];
    if (manifest) {
      if (node.license === null) node.license = normaliseLicense(manifest);
      node.description = manifest.description ?? null;
      node.homepage = manifest.homepage ?? null;
      node.repository = normaliseRepository(manifest.repository);

      if (entry.depth < maxDepthLimit) {
        for (const [childName, childSpec] of Object.entries(
          manifest.dependencies ?? {},
        )) {
          if (!childName || childName === rootName || nodes.has(childName))
            continue;
          queue.push({
            name: childName,
            spec: childSpec,
            kind: "production",
            category: "production",
            depth: entry.depth + 1,
            parent: node.id,
          });
        }
        for (const [childName, childSpec] of Object.entries(
          manifest.optionalDependencies ?? {},
        )) {
          if (!childName || childName === rootName || nodes.has(childName))
            continue;
          queue.push({
            name: childName,
            spec: childSpec,
            kind: "optional",
            category: "optional",
            depth: entry.depth + 1,
            parent: node.id,
          });
        }
      }
    } else if (entry.depth === 1) {
      diagnostics.push({
        severity: "info",
        code: "transitive-unresolved",
        message: `No manifest available for "${entry.name}". Its subtree was not expanded.`,
        path: `dependencies.${entry.name}`,
      });
    }
  }

  // Dependency counts + degree-weighted edge thickness.
  const nodeList = [...nodes.values()];
  const dependencyCounts = new Map<string, number>();
  for (const edge of pendingEdges) {
    dependencyCounts.set(
      edge.source,
      (dependencyCounts.get(edge.source) ?? 0) + 1,
    );
  }
  for (const node of nodeList) {
    node.dependencyCount = dependencyCounts.get(node.id) ?? 0;
  }

  // Log-normalised bloat score so the heatmap stays readable across scales.
  let maxSize = 0;
  for (const node of nodeList) {
    if (node.size > maxSize) maxSize = node.size;
  }
  const maxLog = Math.log1p(maxSize);
  for (const node of nodeList) {
    node.bloat = maxLog > 0 ? Math.min(1, Math.log1p(node.size) / maxLog) : 0;
  }

  const sizeById = new Map(nodeList.map((node) => [node.id, node.size]));
  for (const pending of pendingEdges) {
    const targetSize = sizeById.get(pending.target) ?? 0;
    const weight =
      0.6 + Math.min(1.4, Math.log1p(targetSize) / Math.log1p(1_000_000));
    edges.push({
      id: `${pending.source}->${pending.target}:${pending.kind}`,
      source: pending.source,
      target: pending.target,
      kind: pending.kind,
      versionRange: pending.versionRange,
      weight,
    });
  }

  const licenseBreakdown: Record<string, number> = {};
  let totalSize = 0;
  // Renamed from `maxDepth` — this is the deepest level *actually reached*,
  // distinct from `maxDepthLimit` which caps traversal above.
  let observedMaxDepth = 0;
  for (const node of nodeList) {
    totalSize += node.size;
    if (node.depth > observedMaxDepth) observedMaxDepth = node.depth;
    const key = node.license ?? "UNKNOWN";
    licenseBreakdown[key] = (licenseBreakdown[key] ?? 0) + 1;
  }

  return {
    id: `graph:${rootName}@${rootVersion}`,
    nodes: nodeList,
    edges,
    metadata: {
      source: options.source ?? "package-json",
      sourceRef: options.sourceRef ?? null,
      name: rootName,
      version: rootVersion,
      parsedAt: Date.now(),
      totalNodes: nodeList.length,
      totalEdges: edges.length,
      totalSize,
      maxDepth: observedMaxDepth,
      licenseBreakdown,
    },
  };
}

function categoryToBase(category: NodeCategory): Exclude<NodeCategory, "root"> {
  return category === "root" ? "production" : category;
}

function recordEdge(
  pending: PendingEdge[],
  seen: Set<string>,
  source: string,
  target: string,
  kind: EdgeKind,
  versionRange: string,
): void {
  const key = `${source}->${target}`;
  if (seen.has(key)) return;
  seen.add(key);
  pending.push({ source, target, kind, versionRange });
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Parse a `package.json` string (or pre-parsed object) into a render-ready
 * dependency graph. Never throws — failures surface as diagnostics plus an
 * empty-but-valid graph.
 */
export function parsePackageJson(
  input: string | MinimalManifest,
  options: ParseOptions = {},
): ParseResult {
  const { manifest, diagnostics } = parseRawInput(input);

  if (!manifest) {
    return {
      graph: createEmptyGraph(options.sourceRef ?? null),
      diagnostics,
    };
  }

  const graph = buildGraph(manifest, options, diagnostics);

  if (graph.nodes.length <= 1) {
    diagnostics.push({
      severity: "info",
      code: "no-dependencies",
      message: "The manifest declares no dependencies to visualise.",
    });
  }

  return { graph, diagnostics };
}

export function createEmptyGraph(
  sourceRef: string | null = null,
): DependencyGraph {
  return {
    id: "graph:empty",
    nodes: [],
    edges: [],
    metadata: {
      source: "package-json",
      sourceRef,
      name: ROOT_FALLBACK_NAME,
      version: "0.0.0",
      parsedAt: Date.now(),
      totalNodes: 0,
      totalEdges: 0,
      totalSize: 0,
      maxDepth: 0,
      licenseBreakdown: {},
    },
  };
}
