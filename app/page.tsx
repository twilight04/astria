import { CanvasShell } from "@/components/canvas/canvas-shell";
import { GraphProbe } from "@/components/ui/graph-probe";

export default function Page() {
  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#04050a]">
      <CanvasShell />

      {/* HUD layer */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="pointer-events-auto absolute left-5 top-5 w-[360px] max-h-[calc(100dvh-2.5rem)] overflow-y-auto">
          <GraphProbe />
        </div>

        {/* Bottom-left brand stamp */}
        <div className="pointer-events-none absolute bottom-5 left-5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/20">
          depverse · 3d
        </div>

        {/* Bottom-right hint */}
        <div className="pointer-events-none absolute bottom-5 right-5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/20">
          drag · orbit · scroll · zoom
        </div>
      </div>
    </main>
  );
}
