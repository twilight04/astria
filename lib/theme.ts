import type { EdgeKind, NodeCategory, VersionSpecKind } from "@/types/graph";

/**
 * Mineral / Editorial Observatory palette.
 * Shared across the 3D WebGL scene and the DOM HUD so geometry and typography
 * speak the exact same visual language.
 */
export const CANVAS_BG = "#07080a";

export const CATEGORY_META: Record<
  NodeCategory,
  {
    label: string;
    short: string;
    color: string;
    dimColor: string;
    description: string;
  }
> = {
  root: {
    label: "Root",
    short: "RT",
    color: "#e2b872", // brushed brass
    dimColor: "#3a3123",
    description: "Entry manifest",
  },
  production: {
    label: "Production",
    short: "PR",
    color: "#a8c7e4", // celestial silver-blue
    dimColor: "#242c36",
    description: "Runtime dependencies",
  },
  development: {
    label: "Development",
    short: "DV",
    color: "#c89074", // muted terracotta
    dimColor: "#302420",
    description: "Build & tooling",
  },
  peer: {
    label: "Peer",
    short: "PE",
    color: "#86b9a5", // botanical sage
    dimColor: "#202d28",
    description: "Host expectations",
  },
  optional: {
    label: "Optional",
    short: "OP",
    color: "#949aa6", // cool pewter
    dimColor: "#23252a",
    description: "Conditional modules",
  },
};

export const EDGE_KIND_COLOR: Record<EdgeKind, string> = {
  production: "#8fa8c2",
  development: "#b07f66",
  peer: "#6f9c8a",
  optional: "#6b7280",
};

export const CATEGORY_ORDER: NodeCategory[] = [
  "root",
  "production",
  "development",
  "peer",
  "optional",
];

/**
 * Physically-inspired blackbody thermal ramp for footprint mode:
 * cool pewter → parchment → warm amber → burnt vermilion.
 */
const THERMAL_STOPS: Array<[number, [number, number, number]]> = [
  [0.0, [118, 130, 148]],
  [0.35, [196, 189, 168]],
  [0.68, [224, 158, 86]],
  [1.0, [214, 88, 72]],
];

export function bloatColor(bloat: number): string {
  const t = Math.max(0, Math.min(1, bloat));
  let lower = THERMAL_STOPS[0];
  let upper = THERMAL_STOPS[THERMAL_STOPS.length - 1];

  for (let i = 0; i < THERMAL_STOPS.length - 1; i++) {
    if (t >= THERMAL_STOPS[i][0] && t <= THERMAL_STOPS[i + 1][0]) {
      lower = THERMAL_STOPS[i];
      upper = THERMAL_STOPS[i + 1];
      break;
    }
  }

  const span = upper[0] - lower[0] || 1;
  const local = (t - lower[0]) / span;
  const r = Math.round(lower[1][0] + (upper[1][0] - lower[1][0]) * local);
  const g = Math.round(lower[1][1] + (upper[1][1] - lower[1][1]) * local);
  const b = Math.round(lower[1][2] + (upper[1][2] - lower[1][2]) * local);
  return `rgb(${r}, ${g}, ${b})`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  const decimals = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[i]}`;
}

export const VERSION_SPEC_LABEL: Record<VersionSpecKind, string> = {
  exact: "Exact",
  caret: "Caret",
  tilde: "Tilde",
  range: "Range",
  wildcard: "Wildcard",
  git: "Git",
  url: "URL",
  file: "Local",
  workspace: "Workspace",
  alias: "Alias",
  unknown: "Spec",
};
