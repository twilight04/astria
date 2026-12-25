"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, CornerDownLeft } from "lucide-react";
import { useGraphStore } from "@/store/use-graph-store";
import { CATEGORY_META, formatBytes } from "@/lib/theme";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const graph = useGraphStore((s) => s.graph);
  const searchQuery = useGraphStore((s) => s.searchQuery);
  const setSearchQuery = useGraphStore((s) => s.setSearchQuery);
  const focusNode = useGraphStore((s) => s.focusNode);

  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const results = useMemo(() => {
    if (!graph) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? graph.nodes.filter(
          (n) =>
            n.name.toLowerCase().includes(q) ||
            (n.description?.toLowerCase().includes(q) ?? false),
        )
      : [...graph.nodes].sort((a, b) => b.size - a.size);
    return list.slice(0, 12);
  }, [graph, searchQuery]);

  const safeCursor = results.length === 0 ? 0 : Math.min(cursor, results.length - 1);

  function handleClose() {
    setCursor(0);
    onClose();
  }

  function commit(id: string) {
    focusNode(id);
    setSearchQuery("");
    handleClose();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, Math.max(0, results.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter" && results[safeCursor]) {
      e.preventDefault();
      commit(results[safeCursor].id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[15vh] backdrop-blur-[3px]"
        >
          <motion.div
            key="cmd-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Find package"
            initial={{ y: -12, scale: 0.985, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -8, scale: 0.985, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="atlas-surface w-full max-w-[480px] overflow-hidden rounded-lg border-[#f4f3ef]/[0.14] bg-[#0c0d10]/95"
          >
            <div className="flex items-center gap-3 border-b border-[#f4f3ef]/[0.08] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[#f4f3ef]/42" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCursor(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Jump to a package by name or description…"
                className="w-full bg-transparent text-[13.5px] text-[#f4f3ef] placeholder:text-[#f4f3ef]/34 focus:outline-none"
              />
              <kbd className="kbd">Esc</kbd>
            </div>

            <ul className="max-h-[320px] overflow-y-auto py-1.5">
              {results.length === 0 ? (
                <li className="px-4 py-8 text-center font-mono text-[11px] text-[#f4f3ef]/38">
                  No packages match &ldquo;{searchQuery}&rdquo;.
                </li>
              ) : (
                results.map((node, idx) => {
                  const active = idx === safeCursor;
                  return (
                    <li key={node.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setCursor(idx)}
                        onClick={() => commit(node.id)}
                        className={`flex w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                          active ? "bg-[#e2b872]/[0.1]" : ""
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: CATEGORY_META[node.category].color,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span
                              className={`truncate text-[12.5px] ${
                                active ? "font-medium text-[#f4f3ef]" : "text-[#f4f3ef]/85"
                              }`}
                            >
                              {node.name}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[#f4f3ef]/32">
                              {node.version}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#f4f3ef]/36">
                          {formatBytes(node.size)}
                        </span>
                        <span className="w-7 shrink-0 text-right font-mono text-[10px] tabular-nums text-[#f4f3ef]/30">
                          D{node.depth}
                        </span>
                        {active && (
                          <CornerDownLeft className="h-3 w-3 shrink-0 text-[#e2b872]" />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="flex items-center justify-between border-t border-[#f4f3ef]/[0.07] px-4 py-2 font-mono text-[10px] text-[#f4f3ef]/35">
              <span>Select to focus &amp; inspect</span>
              <span className="flex items-center gap-1.5">
                <kbd className="kbd">↑</kbd>
                <kbd className="kbd">↓</kbd>
                <span>navigate</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
