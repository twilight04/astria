"use client";

import dynamic from "next/dynamic";
import { CanvasSkeleton } from "@/components/canvas/canvas-skeleton";

const GraphCanvas = dynamic(
  () => import("@/components/canvas/graph-canvas").then((m) => m.GraphCanvas),
  { ssr: false, loading: () => <CanvasSkeleton /> },
);

export function CanvasShell() {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#07080a]">
      <div className="absolute inset-0">
        <GraphCanvas />
      </div>
      {/* Subtle optical film grain layer */}
      <div
        aria-hidden="true"
        className="atlas-grain pointer-events-none absolute inset-0 z-[5] opacity-[0.028] mix-blend-screen"
      />
    </div>
  );
}
