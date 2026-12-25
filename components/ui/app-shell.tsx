"use client";

import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { CanvasShell } from "@/components/canvas/canvas-shell";
import { HudChrome } from "@/components/ui/hud-chrome";
import { ExplorerRail } from "@/components/ui/explorer-rail";
import { NodeInspector } from "@/components/ui/node-inspector";
import { CommandPalette } from "@/components/ui/command-palette";
import { ManifestDrawer } from "@/components/ui/manifest-drawer";
import { useGraphStore } from "@/store/use-graph-store";
import { parsePackageJson } from "@/lib/parser/package-parser";
import { SAMPLE_MANIFESTS } from "@/lib/samples/manifests";

export function AppShell() {
  const graph = useGraphStore((s) => s.graph);
  const loadGraph = useGraphStore((s) => s.loadGraph);
  const selectNode = useGraphStore((s) => s.selectNode);
  const viewMode = useGraphStore((s) => s.viewMode);
  const setViewMode = useGraphStore((s) => s.setViewMode);
  const showLabels = useGraphStore((s) => s.showLabels);
  const setShowLabels = useGraphStore((s) => s.setShowLabels);
  const triggerResetCamera = useGraphStore((s) => s.triggerResetCamera);

  const [explorerOpen, setExplorerOpen] = useState<boolean>(true);
  const [explorerTab, setExplorerTab] = useState<"packages" | "diagnostics">(
    "packages",
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [manifestOpen, setManifestOpen] = useState(false);
  const [windowDrag, setWindowDrag] = useState(false);

  // Hydrate immediately with the default reference specimen so the viewport is alive.
  useEffect(() => {
    if (graph) return;
    const sample = SAMPLE_MANIFESTS[0];
    const result = parsePackageJson(sample.manifest, {
      source: "package-json",
      sourceRef: sample.label,
      transitiveMap: sample.transitiveMap,
    });
    loadGraph(result, sample.sourceLabel);
  }, [graph, loadGraph]);

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (e.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        else if (manifestOpen) setManifestOpen(false);
        else selectNode(null);
        return;
      }

      if (inInput || searchOpen || manifestOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key.toLowerCase() === "r") {
        triggerResetCamera();
      } else if (e.key.toLowerCase() === "l") {
        setShowLabels(!showLabels);
      } else if (e.key.toLowerCase() === "b") {
        setViewMode(viewMode === "dependencies" ? "bloat" : "dependencies");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    searchOpen,
    manifestOpen,
    selectNode,
    triggerResetCamera,
    showLabels,
    setShowLabels,
    viewMode,
    setViewMode,
  ]);

  // Collapse the left index rail when the viewport shrinks below desktop width.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const sync = (event: MediaQueryListEvent) => {
      if (event.matches) setExplorerOpen(false);
    };
    mq.addEventListener("change", sync);
    const raf = requestAnimationFrame(() => {
      if (mq.matches) setExplorerOpen(false);
    });
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", sync);
    };
  }, []);

  function handleWindowDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setWindowDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const result = parsePackageJson(text, { source: "package-json" });
      if (result.graph.nodes.length > 0) {
        loadGraph(result, file.name);
      } else {
        setManifestOpen(true);
      }
    };
    reader.readAsText(file);
  }

  return (
    <main
      className="relative h-dvh w-full overflow-hidden bg-[#07080a]"
      onDragOver={(e) => {
        e.preventDefault();
        if (!manifestOpen) setWindowDrag(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setWindowDrag(false);
      }}
      onDrop={handleWindowDrop}
    >
      {/* Full-bleed WebGL observatory */}
      <CanvasShell />

      {/* Minimal architectural HUD */}
      <HudChrome
        explorerOpen={explorerOpen}
        onToggleExplorer={() => setExplorerOpen((v) => !v)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenManifest={() => setManifestOpen(true)}
        onOpenDiagnostics={() => {
          setExplorerTab("diagnostics");
          setExplorerOpen(true);
        }}
      />

      <ExplorerRail
        open={explorerOpen}
        activeTab={explorerTab}
        onTabChange={setExplorerTab}
        onClose={() => setExplorerOpen(false)}
      />

      <NodeInspector />

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />

      <ManifestDrawer
        open={manifestOpen}
        onClose={() => setManifestOpen(false)}
      />

      {/* Full-viewport file drop veil */}
      {windowDrag && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-3 z-50 flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[#e2b872]/60 bg-[#07080a]/78 backdrop-blur-sm"
        >
          <Upload className="h-6 w-6 text-[#e2b872]" />
          <p className="font-serif text-[22px] text-[#f4f3ef]">
            Drop package.json to inspect
          </p>
        </div>
      )}
    </main>
  );
}
