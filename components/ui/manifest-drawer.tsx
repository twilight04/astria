"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, Play, AlertTriangle, ArrowRight } from "lucide-react";
import { useGraphStore } from "@/store/use-graph-store";
import { parsePackageJson } from "@/lib/parser/package-parser";
import { SAMPLE_MANIFESTS, type SampleManifest } from "@/lib/samples/manifests";

interface ManifestDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ManifestDrawer({ open, onClose }: ManifestDrawerProps) {
  const loadGraph = useGraphStore((s) => s.loadGraph);
  const sourceLabel = useGraphStore((s) => s.sourceLabel);

  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function loadSample(sample: SampleManifest) {
    const result = parsePackageJson(sample.manifest, {
      source: "package-json",
      sourceRef: sample.label,
      transitiveMap: sample.transitiveMap,
    });
    loadGraph(result, sample.sourceLabel);
    setError(null);
    onClose();
  }

  function parseText(input: string, label: string) {
    if (!input.trim()) {
      setError("Paste a valid package.json manifest or pick a preset below.");
      return;
    }
    const result = parsePackageJson(input, { source: "package-json" });
    const fatal = result.diagnostics.find((d) => d.severity === "error");
    if (fatal && result.graph.nodes.length === 0) {
      setError(fatal.message);
      return;
    }
    loadGraph(result, label);
    setError(null);
    onClose();
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setRaw(content);
      parseText(content, file.name);
    };
    reader.readAsText(file);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="manifest-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/62 p-4 backdrop-blur-[4px]"
        >
          <motion.div
            key="manifest-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Load manifest"
            initial={{ y: 12, scale: 0.985, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 10, scale: 0.985, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="atlas-surface flex max-h-[86dvh] w-full max-w-[660px] flex-col overflow-hidden rounded-lg border-[#f4f3ef]/[0.14] bg-[#0c0d10]/96"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#f4f3ef]/[0.08] px-6 py-4">
              <div>
                <h2 className="font-serif text-[24px] leading-tight tracking-[-0.01em] text-[#f4f3ef]">
                  Load a manifest
                </h2>
                <p className="mt-0.5 text-[12px] text-[#f4f3ef]/48">
                  Paste any <span className="font-mono text-[#f4f3ef]/70">package.json</span>, drop a file, or inspect a curated reference graph.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close manifest dialog"
                className="flex h-7 w-7 items-center justify-center rounded-[4px] text-[#f4f3ef]/42 transition-colors hover:bg-[#f4f3ef]/[0.06] hover:text-[#f4f3ef]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Curated samples */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f4f3ef]/42">
                    Reference specimens
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {SAMPLE_MANIFESTS.map((sample) => {
                    const isCurrent = sourceLabel === sample.sourceLabel;
                    return (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => loadSample(sample)}
                        className={`group flex flex-col justify-between rounded-md border p-3.5 text-left transition-all ${
                          isCurrent
                            ? "border-[#e2b872]/50 bg-[#e2b872]/[0.07]"
                            : "border-[#f4f3ef]/[0.08] bg-[#f4f3ef]/[0.02] hover:border-[#f4f3ef]/[0.2] hover:bg-[#f4f3ef]/[0.045]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[12px] font-medium text-[#f4f3ef]">
                              {sample.label}
                            </span>
                            <ArrowRight className="h-3 w-3 text-[#f4f3ef]/30 transition-transform group-hover:translate-x-0.5 group-hover:text-[#e2b872]" />
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[#f4f3ef]/48">
                            {sample.subtitle}
                          </p>
                        </div>
                        {isCurrent && (
                          <span className="mt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-[#e2b872]">
                            Loaded
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Paste / drop editor */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f4f3ef]/42">
                    Custom package.json
                  </h3>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 font-mono text-[10px] text-[#f4f3ef]/60 transition-colors hover:text-[#f4f3ef]"
                  >
                    <Upload className="h-3 w-3" />
                    Choose file
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`relative rounded-md border transition-colors ${
                    dragging
                      ? "border-[#e2b872] bg-[#e2b872]/[0.06]"
                      : "border-[#f4f3ef]/[0.09] bg-[#07080a]/90"
                  }`}
                >
                  <textarea
                    value={raw}
                    onChange={(e) => {
                      setRaw(e.target.value);
                      if (error) setError(null);
                    }}
                    spellCheck={false}
                    placeholder={'{\n  "name": "my-app",\n  "version": "1.0.0",\n  "dependencies": {\n    "react": "^19.0.0"\n  }\n}'}
                    className="h-52 w-full resize-none rounded-md bg-transparent p-4 font-mono text-[11.5px] leading-[1.68] text-[#f4f3ef]/86 placeholder:text-[#f4f3ef]/22 focus:outline-none"
                  />
                  {dragging && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-md bg-[#0c0d10]/80 font-mono text-[11px] uppercase tracking-[0.16em] text-[#e2b872]">
                      Drop JSON manifest to parse
                    </div>
                  )}
                </div>

                {error && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-md border border-[#d65848]/35 bg-[#d65848]/[0.09] px-3 py-2 text-[11.5px] text-[#f0b4ac]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d65848]" />
                    <span>{error}</span>
                  </div>
                )}
              </section>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#f4f3ef]/[0.08] px-6 py-3.5">
              <span className="font-mono text-[10px] text-[#f4f3ef]/35">
                Parsed locally in your browser.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 rounded-[4px] px-3 text-[12px] text-[#f4f3ef]/58 transition-colors hover:text-[#f4f3ef]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => parseText(raw, "local package.json")}
                  className="flex h-8 items-center gap-1.5 rounded-[4px] border border-[#e2b872]/50 bg-[#e2b872]/[0.16] px-4 text-[12px] font-medium text-[#f4e4c4] transition-colors hover:bg-[#e2b872]/[0.24]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Render graph
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
