"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, AlertTriangle, Info, X, ArrowUpRight } from "lucide-react";
import { useGraphStore } from "@/store/use-graph-store";
import { bloatColor, CATEGORY_META, formatBytes } from "@/lib/theme";

type Tab = "packages" | "diagnostics";
type SortKey = "bloat" | "depth" | "name";

interface ExplorerRailProps {
  open: boolean;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onClose: () => void;
}

export function ExplorerRail({
  open,
  activeTab,
  onTabChange,
  onClose,
}: ExplorerRailProps) {
  const graph = useGraphStore((s) => s.graph);
  const diagnostics = useGraphStore((s) => s.diagnostics);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const visibleCategories = useGraphStore((s) => s.visibleCategories);
  const viewMode = useGraphStore((s) => s.viewMode);
  const setViewMode = useGraphStore((s) => s.setViewMode);
  const selectNode = useGraphStore((s) => s.selectNode);
  const focusNode = useGraphStore((s) => s.focusNode);
  const hoverNode = useGraphStore((s) => s.hoverNode);

  const [filter, setFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("bloat");

  const nodes = useMemo(() => {
    if (!graph) return [];
    const q = filter.trim().toLowerCase();
    const list = graph.nodes.filter((n) => {
      if (!visibleCategories[n.category]) return false;
      if (q && !n.name.toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (a.category === "root") return -1;
      if (b.category === "root") return 1;
      if (sortBy === "bloat") return b.size - a.size || a.name.localeCompare(b.name);
      if (sortBy === "depth") return a.depth - b.depth || b.size - a.size;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [graph, visibleCategories, filter, sortBy]);

  const maxSize = useMemo(
    () => Math.max(1, ...nodes.map((n) => n.size)),
    [nodes],
  );

  const errors = diagnostics.filter((d) => d.severity === "error").length;
  const warnings = diagnostics.filter((d) => d.severity === "warning").length;

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          key="explorer-rail"
          initial={{ x: -18, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -18, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="atlas-surface pointer-events-auto fixed bottom-14 left-4 top-16 z-20 flex w-[268px] flex-col overflow-hidden rounded-md sm:left-5"
        >
          {/* Tabs header */}
          <div className="flex items-center justify-between border-b border-[#f4f3ef]/[0.08] px-2.5 py-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onTabChange("packages")}
                className={`rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  activeTab === "packages"
                    ? "bg-[#f4f3ef]/[0.09] text-[#f4f3ef]"
                    : "text-[#f4f3ef]/45 hover:text-[#f4f3ef]/80"
                }`}
              >
                Index
                <span className="ml-1.5 font-mono text-[10px] tabular-nums text-[#f4f3ef]/40">
                  {nodes.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onTabChange("diagnostics")}
                className={`rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  activeTab === "diagnostics"
                    ? "bg-[#f4f3ef]/[0.09] text-[#f4f3ef]"
                    : "text-[#f4f3ef]/45 hover:text-[#f4f3ef]/80"
                }`}
              >
                Log
                {diagnostics.length > 0 && (
                  <span
                    className={`ml-1.5 font-mono text-[10px] tabular-nums ${
                      errors > 0
                        ? "text-[#d65848]"
                        : warnings > 0
                          ? "text-[#e2b872]"
                          : "text-[#f4f3ef]/40"
                    }`}
                  >
                    {diagnostics.length}
                  </span>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#f4f3ef]/40 transition-colors hover:bg-[#f4f3ef]/[0.06] hover:text-[#f4f3ef]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          {activeTab === "packages" ? (
            <>
              {/* Filter + sort controls */}
              <div className="space-y-2 border-b border-[#f4f3ef]/[0.07] px-3 py-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#f4f3ef]/35" />
                  <input
                    type="text"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter packages…"
                    className="h-7 w-full rounded-[4px] border border-[#f4f3ef]/[0.08] bg-[#07080a]/70 pl-7 pr-7 text-[11px] text-[#f4f3ef] placeholder:text-[#f4f3ef]/30 focus:border-[#e2b872]/50 focus:outline-none"
                  />
                  {filter && (
                    <button
                      type="button"
                      onClick={() => setFilter("")}
                      aria-label="Clear filter"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#f4f3ef]/35 hover:text-[#f4f3ef]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {/* Mode switcher visible on compact viewports where top center controls hide */}
                <div className="flex items-center gap-1 rounded-[4px] border border-[#f4f3ef]/[0.07] bg-[#07080a]/50 p-0.5 lg:hidden">
                  {(
                    [
                      { id: "dependencies", label: "Topology" },
                      { id: "bloat", label: "Footprint" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewMode(mode.id)}
                      className={`flex-1 rounded-[3px] py-1 text-[10px] font-medium transition-colors ${
                        viewMode === mode.id
                          ? "bg-[#f4f3ef]/[0.1] text-[#f4f3ef]"
                          : "text-[#f4f3ef]/42 hover:text-[#f4f3ef]/75"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#f4f3ef]/35">
                    Sort by
                  </span>
                  <div className="flex items-center gap-0.5">
                    {(
                      [
                        { id: "bloat", label: "Size" },
                        { id: "depth", label: "Depth" },
                        { id: "name", label: "Name" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSortBy(s.id)}
                        className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                          sortBy === s.id
                            ? "bg-[#f4f3ef]/[0.09] text-[#f4f3ef]"
                            : "text-[#f4f3ef]/38 hover:text-[#f4f3ef]/75"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Package list */}
              <ul
                className="flex-1 overflow-y-auto divide-y divide-[#f4f3ef]/[0.04]"
                onMouseLeave={() => hoverNode(null)}
              >
                {nodes.length === 0 ? (
                  <li className="px-4 py-8 text-center font-mono text-[11px] text-[#f4f3ef]/35">
                    No matching packages.
                  </li>
                ) : (
                  nodes.map((node) => {
                    const active = selectedNodeId === node.id;
                    const dotColor =
                      viewMode === "bloat" && node.category !== "root"
                        ? bloatColor(node.bloat)
                        : CATEGORY_META[node.category].color;
                    const pct = Math.max(4, Math.round((node.size / maxSize) * 100));

                    return (
                      <li key={node.id}>
                        <button
                          type="button"
                          onClick={() => selectNode(node.id)}
                          onDoubleClick={() => focusNode(node.id)}
                          onMouseEnter={() => hoverNode(node.id)}
                          className={`group relative flex w-full flex-col gap-1 px-3 py-2 text-left transition-colors ${
                            active
                              ? "bg-[#e2b872]/[0.09]"
                              : "hover:bg-[#f4f3ef]/[0.035]"
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-0 left-0 w-[2px] bg-[#e2b872]"
                            />
                          )}
                          <div className="flex items-center gap-2">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                            <span
                              className={`min-w-0 flex-1 truncate text-[12px] ${
                                active
                                  ? "font-medium text-[#f4f3ef]"
                                  : "text-[#f4f3ef]/80 group-hover:text-[#f4f3ef]"
                              }`}
                            >
                              {node.name}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#f4f3ef]/35">
                              D{node.depth}
                            </span>
                            <ArrowUpRight className="hidden h-3 w-3 shrink-0 text-[#f4f3ef]/35 group-hover:block" />
                          </div>
                          <div className="flex items-center gap-2 pl-3.5">
                            <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-[#f4f3ef]/[0.07]">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: dotColor,
                                  opacity: active ? 0.95 : 0.45,
                                }}
                              />
                            </div>
                            <span className="w-12 shrink-0 text-right font-mono text-[10px] tabular-nums text-[#f4f3ef]/42">
                              {formatBytes(node.size)}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>

              <div className="border-t border-[#f4f3ef]/[0.07] px-3 py-2 font-mono text-[9px] tracking-[0.08em] text-[#f4f3ef]/32">
                Double-click any entry to focus camera
              </div>
            </>
          ) : (
            <ul className="flex-1 overflow-y-auto divide-y divide-[#f4f3ef]/[0.05]">
              {diagnostics.length === 0 ? (
                <li className="px-4 py-8 text-center font-mono text-[11px] text-[#f4f3ef]/38">
                  Clean parse. No diagnostics reported.
                </li>
              ) : (
                diagnostics.map((d, i) => (
                  <li key={`${d.code}-${i}`} className="space-y-1 px-3.5 py-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em]">
                      {d.severity === "error" ? (
                        <>
                          <AlertTriangle className="h-3 w-3 text-[#d65848]" />
                          <span className="text-[#d65848]">Error</span>
                        </>
                      ) : d.severity === "warning" ? (
                        <>
                          <AlertTriangle className="h-3 w-3 text-[#e2b872]" />
                          <span className="text-[#e2b872]">Warning</span>
                        </>
                      ) : (
                        <>
                          <Info className="h-3 w-3 text-[#f4f3ef]/45" />
                          <span className="text-[#f4f3ef]/45">Notice</span>
                        </>
                      )}
                      {d.path && (
                        <span className="ml-auto truncate text-[9px] normal-case tracking-normal text-[#f4f3ef]/30">
                          {d.path}
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-[#f4f3ef]/68">
                      {d.message}
                    </p>
                  </li>
                ))
              )}
            </ul>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
