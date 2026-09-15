"use client";

import dynamic from "next/dynamic";
import { CanvasSkeleton } from "@/components/canvas/canvas-skeleton";

const GraphCanvas = dynamic(
  () => import("@/components/canvas/graph-canvas").then((m) => m.GraphCanvas),
  { ssr: false, loading: () => <CanvasSkeleton /> },
);

export function CanvasShell() {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#050508]">
      <div className="absolute inset-0">
        <GraphCanvas />
      </div>
      <div className="pointer-events-none absolute inset-0 z-10">
        {/* Phase 4 HUD mounts here */}
      </div>
    </div>
  );
}
