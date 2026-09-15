// lib/parser/version-spec.ts
/**
 * Classifies raw dependency specifiers without pulling in a full semver
 * implementation. We only need to know *what kind* of range this is and, when
 * possible, which concrete version it resolves around.
 */

import type { VersionSpec } from "@/types/graph";

const GIT_HOST_RE = /^(github|gitlab|bitbucket|gist):/i;
const GIT_SHORTHAND_RE = /^[\w.-]+\/[\w.-]+(#.*)?$/;
const EXACT_RE = /^[v=]?\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/;
const PARTIAL_RE = /^\d+(?:\.\d+)?(?:\.\d+)?$/;
const RANGE_HINT_RE = /[<>|]|\s-\s|\*|\bx\b/i;

function stripPrefix(value: string): string {
  return value.replace(/^[v=]/, "").trim();
}

export function classifyVersionSpec(raw: string): VersionSpec {
  const spec = raw.trim();

  // npm:react@^18.2.0 — aliased install.
  if (spec.startsWith("npm:")) {
    const rest = spec.slice(4);
    const at = rest.lastIndexOf("@");
    const aliasOf = at > 0 ? rest.slice(0, at) : rest;
    const inner = classifyVersionSpec(at > 0 ? rest.slice(at + 1) : "*");
    return {
      raw: spec,
      kind: "alias",
      base: inner.base,
      aliasOf: aliasOf || null,
    };
  }

  if (spec.startsWith("workspace:")) {
    return { raw: spec, kind: "workspace", base: null, aliasOf: null };
  }

  if (
    spec.startsWith("file:") ||
    spec.startsWith("link:") ||
    spec.startsWith("portal:") ||
    spec.startsWith("./") ||
    spec.startsWith("../") ||
    spec.startsWith("/")
  ) {
    return { raw: spec, kind: "file", base: null, aliasOf: null };
  }

  if (/^https?:\/\//i.test(spec)) {
    return { raw: spec, kind: "url", base: null, aliasOf: null };
  }

  if (
    spec.startsWith("git+") ||
    spec.startsWith("git:") ||
    GIT_HOST_RE.test(spec) ||
    GIT_SHORTHAND_RE.test(spec)
  ) {
    return { raw: spec, kind: "git", base: null, aliasOf: null };
  }

  if (
    spec === "" ||
    spec === "*" ||
    spec === "x" ||
    spec === "latest" ||
    spec === "next"
  ) {
    return { raw: spec, kind: "wildcard", base: null, aliasOf: null };
  }

  if (spec.startsWith("^")) {
    return {
      raw: spec,
      kind: "caret",
      base: stripPrefix(spec.slice(1)),
      aliasOf: null,
    };
  }

  if (spec.startsWith("~")) {
    return {
      raw: spec,
      kind: "tilde",
      base: stripPrefix(spec.slice(1)),
      aliasOf: null,
    };
  }

  if (EXACT_RE.test(spec)) {
    return { raw: spec, kind: "exact", base: stripPrefix(spec), aliasOf: null };
  }

  if (PARTIAL_RE.test(spec) || RANGE_HINT_RE.test(spec)) {
    const match = spec.match(/\d+\.\d+\.\d+/);
    return {
      raw: spec,
      kind: "range",
      base: match ? match[0] : null,
      aliasOf: null,
    };
  }

  return { raw: spec, kind: "unknown", base: null, aliasOf: null };
}

/** True when the spec points at something that is not a registry version. */
export function isNonRegistrySpec(spec: VersionSpec): boolean {
  return (
    spec.kind === "file" ||
    spec.kind === "url" ||
    spec.kind === "git" ||
    spec.kind === "workspace"
  );
}
