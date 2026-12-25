"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Crosshair,
  ExternalLink,
  ArrowDownRight,
  ArrowUpLeft,
} from "lucide-react";
import { useGraphStore } from "@/store/use-graph-store";
import {
  bloatColor,
  CATEGORY_META,
  formatBytes,
  VERSION_SPEC_LABEL,
} from "@/lib/theme";

export function NodeInspector() {
  const graph = useGraphStore((s) => s.graph);
  const nodeIndex = useGraphStore((s) => s.nodeIndex);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const viewMode = useGraphStore((s) => s.viewMode);
  const selectNode = useGraphStore((s) => s.selectNode);
  const focusNode = useGraphStore((s) => s.focusNode);
  const hoverNode = useGraphStore((s) => s.hoverNode);

  const node = selectedNodeId ? nodeIndex[selectedNodeId] ?? null : null;

  const relations = useMemo(() => {
    if (!graph || !node) return { dependents: [], dependencies: [] };
    const dependents: Array<{ id: string; range: string }> = [];
    const dependencies: Array<{ id: string; range: string }> = [];
    for (const edge of graph.edges) {
      if (edge.target === node.id) {
        dependents.push({ id: edge.source, range: edge.versionRange });
      }
      if (edge.source === node.id) {
        dependencies.push({ id: edge.target, range: edge.versionRange });
      }
    }
    return { dependents, dependencies };
  }, [graph, node]);

  return (
    <AnimatePresence>
      {node && (
        <motion.aside
          key="node-inspector"
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 20, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="atlas-surface pointer-events-auto fixed bottom-14 right-4 top-16 z-20 flex w-[292px] flex-col overflow-hidden rounded-md sm:right-5"
        >
          {/* Specimen header */}
          <div className="border-b border-[#f4f3ef]/[0.08] px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      viewMode === "bloat" && node.category !== "root"
                        ? bloatColor(node.bloat)
                        : CATEGORY_META[node.category].color,
                  }}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f4f3ef]/58">
                  {CATEGORY_META[node.category].label}
                </span>
                <span className="font-mono text-[10px] text-[#f4f3ef]/28">
                  · D{node.depth}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => focusNode(node.id)}
                  title="Focus camera on package"
                  aria-label="Focus camera on package"
                  className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#f4f3ef]/45 transition-colors hover:bg-[#f4f3ef]/[0.07] hover:text-[#e2b872]"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => selectNode(null)}
                  title="Close inspector (Esc)"
                  aria-label="Close inspector"
                  className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#f4f3ef]/45 transition-colors hover:bg-[#f4f3ef]/[0.07] hover:text-[#f4f3ef]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <h2 className="mt-2.5 break-words font-serif text-[23px] leading-[1.12] tracking-[-0.01em] text-[#f4f3ef]">
              {node.name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-[3px] border border-[#f4f3ef]/[0.1] bg-[#f4f3ef]/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f3ef]/78">
                {node.version || "—"}
              </span>
              <span className="rounded-[3px] border border-[#f4f3ef]/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f3ef]/45">
                {VERSION_SPEC_LABEL[node.versionKind]}
              </span>
              {node.license && (
                <span className="rounded-[3px] border border-[#f4f3ef]/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f3ef]/45">
                  {node.license}
                </span>
              )}
            </div>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#f4f3ef]/[0.07]">
            {node.description && (
              <p className="px-4 py-3 text-[12px] leading-relaxed text-[#f4f3ef]/62">
                {node.description}
              </p>
            )}

            {/* Telemetry grid */}
            <div className="grid grid-cols-2 divide-x divide-[#f4f3ef]/[0.07]">
              <div className="px-4 py-3">
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#f4f3ef]/36">
                  Footprint
                </div>
                <div className="mt-1 font-mono text-[14px] font-medium tabular-nums text-[#f4f3ef]">
                  {formatBytes(node.size)}
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#f4f3ef]/36">
                  Outgoing
                </div>
                <div className="mt-1 font-mono text-[14px] font-medium tabular-nums text-[#f4f3ef]">
                  {node.dependencyCount}
                </div>
              </div>
            </div>

            {/* Bloat meter */}
            <div className="px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#f4f3ef]/36">
                  Relative weight
                </span>
                <span className="font-mono text-[10px] tabular-nums text-[#f4f3ef]/72">
                  {Math.round(node.bloat * 100)}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f4f3ef]/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, Math.round(node.bloat * 100))}%`,
                    backgroundColor: bloatColor(node.bloat),
                  }}
                />
              </div>
            </div>

            {/* Dependents (incoming) */}
            {relations.dependents.length > 0 && (
              <div className="px-4 py-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#f4f3ef]/38">
                  <ArrowUpLeft className="h-3 w-3" />
                  <span>Required by</span>
                  <span className="ml-auto tabular-nums text-[#f4f3ef]/28">
                    {relations.dependents.length}
                  </span>
                </div>
                <ul className="space-y-1">
                  {relations.dependents.map((rel) => {
                    const target = nodeIndex[rel.id];
                    if (!target) return null;
                    return (
                      <li key={rel.id}>
                        <button
                          type="button"
                          onClick={() => focusNode(target.id)}
                          onMouseEnter={() => hoverNode(target.id)}
                          onMouseLeave={() => hoverNode(null)}
                          className="flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left transition-colors hover:bg-[#f4f3ef]/[0.05]"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                CATEGORY_META[target.category].color,
                            }}
                          />
                          <span className="min-w-0 flex-1 truncate text-[11.5px] text-[#f4f3ef]/82">
                            {target.name}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[#f4f3ef]/32">
                            {rel.range}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Dependencies (outgoing) */}
            {relations.dependencies.length > 0 && (
              <div className="px-4 py-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#f4f3ef]/38">
                  <ArrowDownRight className="h-3 w-3" />
                  <span>Depends on</span>
                  <span className="ml-auto tabular-nums text-[#f4f3ef]/28">
                    {relations.dependencies.length}
                  </span>
                </div>
                <ul className="space-y-1">
                  {relations.dependencies.map((rel) => {
                    const target = nodeIndex[rel.id];
                    if (!target) return null;
                    return (
                      <li key={rel.id}>
                        <button
                          type="button"
                          onClick={() => focusNode(target.id)}
                          onMouseEnter={() => hoverNode(target.id)}
                          onMouseLeave={() => hoverNode(null)}
                          className="flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left transition-colors hover:bg-[#f4f3ef]/[0.05]"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                CATEGORY_META[target.category].color,
                            }}
                          />
                          <span className="min-w-0 flex-1 truncate text-[11.5px] text-[#f4f3ef]/82">
                            {target.name}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[#f4f3ef]/32">
                            {formatBytes(target.size)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex items-center gap-2 border-t border-[#f4f3ef]/[0.08] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => focusNode(node.id)}
              className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[4px] border border-[#f4f3ef]/[0.1] bg-[#f4f3ef]/[0.05] text-[11px] font-medium text-[#f4f3ef]/90 transition-colors hover:border-[#e2b872]/50 hover:bg-[#e2b872]/[0.12] hover:text-[#f4e4c4]"
            >
              <Crosshair className="h-3 w-3" />
              Focus node
            </button>
            {(node.homepage || node.repository) && (
              <a
                href={node.homepage ?? node.repository ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 items-center justify-center gap-1.5 rounded-[4px] border border-[#f4f3ef]/[0.1] px-2.5 text-[11px] text-[#f4f3ef]/68 transition-colors hover:border-[#f4f3ef]/[0.2] hover:text-[#f4f3ef]"
                title={node.homepage ?? node.repository ?? undefined}
              >
                <ExternalLink className="h-3 w-3" />
                <span>Docs</span>
              </a>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
