"use client";

import { motion } from "framer-motion";
import {
  Search,
  Tag,
  RotateCcw,
  FileJson2,
  PanelLeft,
  AlertTriangle,
} from "lucide-react";
import { useGraphStore } from "@/store/use-graph-store";
import { CATEGORY_META, CATEGORY_ORDER, formatBytes } from "@/lib/theme";
import { BrandMark } from "@/components/ui/brand-mark";
import type { NodeCategory } from "@/types/graph";

interface HudChromeProps {
  explorerOpen: boolean;
  onToggleExplorer: () => void;
  onOpenSearch: () => void;
  onOpenManifest: () => void;
  onOpenDiagnostics: () => void;
}

const FILTER_CATEGORIES: NodeCategory[] = CATEGORY_ORDER.filter(
  (c) => c !== "root",
);

export function HudChrome({
  explorerOpen,
  onToggleExplorer,
  onOpenSearch,
  onOpenManifest,
  onOpenDiagnostics,
}: HudChromeProps) {
  const graph = useGraphStore((s) => s.graph);
  const viewMode = useGraphStore((s) => s.viewMode);
  const setViewMode = useGraphStore((s) => s.setViewMode);
  const visibleCategories = useGraphStore((s) => s.visibleCategories);
  const toggleCategory = useGraphStore((s) => s.toggleCategory);
  const showLabels = useGraphStore((s) => s.showLabels);
  const setShowLabels = useGraphStore((s) => s.setShowLabels);
  const triggerResetCamera = useGraphStore((s) => s.triggerResetCamera);
  const diagnostics = useGraphStore((s) => s.diagnostics);
  const sourceLabel = useGraphStore((s) => s.sourceLabel);

  const issueCount = diagnostics.filter(
    (d) => d.severity === "warning" || d.severity === "error",
  ).length;

  return (
    <>
      {/* Top Floating Architectural Header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        {/* Left: Explorer toggle + Wordmark + Active Specimen */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleExplorer}
            aria-label={explorerOpen ? "Collapse package index" : "Expand package index"}
            aria-pressed={explorerOpen}
            title="Toggle package index"
            className={`atlas-surface flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
              explorerOpen
                ? "text-[#f4f3ef] border-[#f4f3ef]/[0.18]"
                : "text-[#f4f3ef]/55 hover:text-[#f4f3ef]"
            }`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>

          <div className="atlas-surface flex h-9 items-center gap-3 rounded-md px-3.5">
            <div className="flex items-center gap-2 text-[#f4f3ef]">
              <BrandMark className="h-4 w-4 text-[#f4f3ef]" />
              <span className="font-serif text-[17px] leading-none tracking-[-0.01em] text-[#f4f3ef]">
                Depverse
              </span>
            </div>

            {graph && (
              <>
                <span className="h-3.5 w-px bg-[#f4f3ef]/[0.1]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={onOpenManifest}
                  className="flex items-baseline gap-2 text-left transition-opacity hover:opacity-80"
                  title="Switch or import manifest"
                >
                  <span className="max-w-[140px] truncate text-[12px] font-medium text-[#f4f3ef]/90 sm:max-w-[190px]">
                    {graph.metadata.name}
                  </span>
                  <span className="hidden font-mono text-[10px] tabular-nums text-[#f4f3ef]/42 sm:inline">
                    v{graph.metadata.version}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Center: View Mode Segmented Switch + Category Filter Toggles */}
        <div className="pointer-events-auto hidden items-center gap-2 lg:flex">
          <div
            role="tablist"
            aria-label="Color encoding"
            className="atlas-surface flex h-9 items-center rounded-md p-1"
          >
            {(
              [
                { id: "dependencies", label: "Topology" },
                { id: "bloat", label: "Footprint" },
              ] as const
            ).map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewMode(tab.id)}
                  className={`relative h-7 rounded-[4px] px-3 text-[11px] font-medium tracking-[0.01em] transition-colors ${
                    active ? "text-[#f4f3ef]" : "text-[#f4f3ef]/48 hover:text-[#f4f3ef]/80"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="view-mode-pill"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-[4px] bg-[#f4f3ef]/[0.09] ring-1 ring-[#f4f3ef]/[0.12]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {viewMode === "dependencies" ? (
            <div className="atlas-surface flex h-9 items-center gap-0.5 rounded-md px-1.5">
              {FILTER_CATEGORIES.map((category) => {
                const meta = CATEGORY_META[category];
                const active = visibleCategories[category];
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCategory(category)}
                    title={`Toggle ${meta.label.toLowerCase()} dependencies`}
                    className={`flex h-7 items-center gap-1.5 rounded-[4px] px-2 text-[11px] transition-all ${
                      active
                        ? "text-[#f4f3ef]/82 hover:bg-[#f4f3ef]/[0.05]"
                        : "text-[#f4f3ef]/28 line-through hover:text-[#f4f3ef]/50"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full transition-opacity"
                      style={{
                        backgroundColor: meta.color,
                        opacity: active ? 1 : 0.25,
                      }}
                    />
                    <span>{meta.label === "Production" ? "Prod" : meta.label === "Development" ? "Dev" : meta.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="atlas-surface flex h-9 items-center gap-2.5 rounded-md px-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#f4f3ef]/45">
                Light
              </span>
              <div
                aria-hidden="true"
                className="h-1.5 w-24 rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, rgb(118,130,148) 0%, rgb(196,189,168) 38%, rgb(224,158,86) 72%, rgb(214,88,72) 100%)",
                }}
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#f4f3ef]/45">
                Heavy
              </span>
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="atlas-surface flex h-9 items-center gap-2.5 rounded-md px-3 text-[12px] text-[#f4f3ef]/58 transition-colors hover:border-[#f4f3ef]/[0.16] hover:text-[#f4f3ef]"
            title="Find package (⌘K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Find</span>
            <kbd className="kbd hidden sm:inline-flex">⌘K</kbd>
          </button>

          <div className="atlas-surface flex h-9 items-center rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setShowLabels(!showLabels)}
              aria-pressed={showLabels}
              aria-label="Toggle node labels"
              title="Toggle labels (L)"
              className={`flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors ${
                showLabels
                  ? "bg-[#f4f3ef]/[0.08] text-[#f4f3ef]"
                  : "text-[#f4f3ef]/45 hover:text-[#f4f3ef]/85"
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={triggerResetCamera}
              aria-label="Reset camera view"
              title="Reset view (R)"
              className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#f4f3ef]/45 transition-colors hover:bg-[#f4f3ef]/[0.05] hover:text-[#f4f3ef]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenManifest}
            className="flex h-9 items-center gap-2 rounded-md border border-[#e2b872]/35 bg-[#e2b872]/[0.11] px-3.5 text-[12px] font-medium text-[#f4e4c4] transition-colors hover:border-[#e2b872]/60 hover:bg-[#e2b872]/[0.18]"
          >
            <FileJson2 className="h-3.5 w-3.5 text-[#e2b872]" />
            <span className="hidden sm:inline">Manifest</span>
          </button>
        </div>
      </header>

      {/* Bottom Telemetry Strip */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 px-4 py-3.5 sm:px-5">
        {/* Bottom-left metrics */}
        <div className="pointer-events-auto atlas-surface flex items-center divide-x divide-[#f4f3ef]/[0.08] rounded-md">
          {graph ? (
            <>
              <div className="flex items-baseline gap-1.5 px-3 py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f4f3ef]/38">
                  Pkg
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#f4f3ef]/88">
                  {graph.metadata.totalNodes}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 px-3 py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f4f3ef]/38">
                  Edges
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#f4f3ef]/88">
                  {graph.metadata.totalEdges}
                </span>
              </div>
              <div className="hidden items-baseline gap-1.5 px-3 py-1.5 sm:flex">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f4f3ef]/38">
                  Depth
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#f4f3ef]/88">
                  {graph.metadata.maxDepth}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 px-3 py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f4f3ef]/38">
                  Est.
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#f4f3ef]/88">
                  {formatBytes(graph.metadata.totalSize)}
                </span>
              </div>
              {sourceLabel && (
                <div className="hidden items-baseline gap-1.5 px-3 py-1.5 md:flex">
                  <span className="font-mono text-[10px] tracking-[0.04em] text-[#f4f3ef]/42">
                    {sourceLabel}
                  </span>
                </div>
              )}
              {issueCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenDiagnostics}
                  className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] text-[#e2b872] transition-colors hover:bg-[#f4f3ef]/[0.05]"
                >
                  <AlertTriangle className="h-3 w-3" />
                  <span className="tabular-nums">{issueCount}</span>
                </button>
              )}
            </>
          ) : (
            <div className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f4f3ef]/45">
              No manifest loaded
            </div>
          )}
        </div>

        {/* Bottom-right quiet interaction legend */}
        <div className="hidden items-center gap-4 font-mono text-[10px] tracking-[0.08em] text-[#f4f3ef]/38 md:flex">
          <span className="flex items-center gap-1.5">
            <span className="text-[#f4f3ef]/58">Drag</span> orbit
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-[#f4f3ef]/58">Scroll</span> zoom
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-[#f4f3ef]/58">Click</span> inspect
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="kbd">R</kbd> reset
          </span>
        </div>
      </footer>
    </>
  );
}
