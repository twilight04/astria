"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  RotateCcw,
  ChevronDown,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useGraphStore } from "@/store/use-graph-store";
import { parsePackageJson } from "@/lib/parser/package-parser";

function CornerBrackets() {
  const base =
    "pointer-events-none absolute h-2.5 w-2.5 border-white/20 transition-colors duration-300";
  return (
    <>
      <span
        className={`${base} left-0 top-0 border-l border-t rounded-tl-md`}
      />
      <span
        className={`${base} right-0 top-0 border-r border-t rounded-tr-md`}
      />
      <span
        className={`${base} bottom-0 left-0 border-b border-l rounded-bl-md`}
      />
      <span
        className={`${base} bottom-0 right-0 border-b border-r rounded-br-md`}
      />
    </>
  );
}

export function GraphProbe() {
  const [raw, setRaw] = useState("");
  const [pending, startTransition] = useTransition();
  const [showDiag, setShowDiag] = useState(false);

  const graph = useGraphStore((s) => s.graph);
  const status = useGraphStore((s) => s.status);
  const diagnostics = useGraphStore((s) => s.diagnostics);
  const loadGraph = useGraphStore((s) => s.loadGraph);
  const selectNode = useGraphStore((s) => s.selectNode);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);

  const errors = diagnostics.filter((d) => d.severity === "error").length;
  const warnings = diagnostics.filter((d) => d.severity === "warning").length;

  function handleParse() {
    startTransition(() => {
      const result = parsePackageJson(raw, { source: "package-json" });
      loadGraph(result, "local package.json");
    });
  }

  function handleReset() {
    setRaw("");
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0b12]/72 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_24px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
      <CornerBrackets />

      {/* Header */}
      <header className="flex items-center justify-between border-b border-white/[0.05] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/60" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </div>
          <h1 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-white/90">
            depverse
          </h1>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/25">
            / probe
          </span>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em]">
          <span
            className={
              status === "ready"
                ? "text-emerald-400/90"
                : status === "error"
                  ? "text-red-400/90"
                  : "text-white/35"
            }
          >
            {status}
          </span>
        </div>
      </header>

      {/* Manifest input */}
      <div className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/35">
            manifest
          </label>
          <button
            onClick={handleReset}
            className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/30 transition-colors hover:text-white/70"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            reset
          </button>
        </div>

        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          spellCheck={false}
          className="h-44 w-full resize-none rounded-lg border border-white/[0.06] bg-[#05060a]/80 p-3 font-mono text-[11px] leading-[1.7] text-white/75 outline-none transition-colors placeholder:text-white/20 focus:border-white/20 focus:bg-[#05060a]"
          placeholder="{ ... }"
        />

        <button
          onClick={handleParse}
          disabled={pending}
          className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg border border-white/[0.08] bg-white/[0.03] py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-white/80 transition-all hover:border-white/20 hover:bg-white/[0.06] disabled:opacity-40"
        >
          <Play className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          {pending ? "parsing…" : "parse graph"}
        </button>
      </div>

      {/* Diagnostics toggle */}
      {diagnostics.length > 0 && (
        <div className="border-t border-white/[0.05]">
          <button
            onClick={() => setShowDiag((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3 transition-colors hover:bg-white/[0.02]"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/35">
                diagnostics
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                {errors > 0 && (
                  <span className="flex items-center gap-1 text-red-400/80">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    {errors}
                  </span>
                )}
                {warnings > 0 && (
                  <span className="flex items-center gap-1 text-amber-400/80">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    {warnings}
                  </span>
                )}
                <span className="flex items-center gap-1 text-white/35">
                  <Info className="h-2.5 w-2.5" />
                  {diagnostics.length - errors - warnings}
                </span>
              </div>
            </div>
            <ChevronDown
              className={`h-3.5 w-3.5 text-white/30 transition-transform ${
                showDiag ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {showDiag && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <ul className="max-h-48 space-y-2 overflow-y-auto border-t border-white/[0.04] px-5 py-4">
                  {diagnostics.map((d, i) => (
                    <li
                      key={i}
                      className="flex gap-2 font-mono text-[10px] leading-relaxed"
                    >
                      <span
                        className={
                          d.severity === "error"
                            ? "shrink-0 text-red-400/70"
                            : d.severity === "warning"
                              ? "shrink-0 text-amber-400/70"
                              : "shrink-0 text-white/25"
                        }
                      >
                        {d.severity === "error"
                          ? "ERR"
                          : d.severity === "warning"
                            ? "WRN"
                            : "INF"}
                      </span>
                      <span className="text-white/45">{d.message}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Graph summary + node list */}
      {graph && (
        <div className="border-t border-white/[0.05]">
          <div className="grid grid-cols-3 gap-px border-b border-white/[0.05] bg-white/[0.02]">
            {[
              { label: "nodes", value: graph.metadata.totalNodes },
              { label: "edges", value: graph.metadata.totalEdges },
              {
                label: "size",
                value: `${(graph.metadata.totalSize / 1024 / 1024).toFixed(1)}mb`,
              },
            ].map((s) => (
              <div key={s.label} className="px-5 py-3">
                <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/30">
                  {s.label}
                </div>
                <div className="mt-0.5 font-mono text-sm tabular-nums text-white/85">
                  {s.value}
                </div>
              </div>
            ))}
          </div>

          <ul className="max-h-64 divide-y divide-white/[0.03] overflow-y-auto">
            {graph.nodes.map((node) => (
              <li key={node.id}>
                <button
                  onClick={() => selectNode(node.id)}
                  className={`group flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors ${
                    selectedNodeId === node.id
                      ? "bg-white/[0.04]"
                      : "hover:bg-white/[0.02]"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full transition-transform group-hover:scale-125"
                    style={{
                      background:
                        node.category === "root"
                          ? "#fbbf24"
                          : node.category === "production"
                            ? "#22d3ee"
                            : node.category === "development"
                              ? "#a78bfa"
                              : node.category === "peer"
                                ? "#f472b6"
                                : "#34d399",
                    }}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-white/75">
                    {node.name}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-white/25">
                    d{node.depth}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
