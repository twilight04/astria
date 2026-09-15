"use client";

export function CanvasSkeleton() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#050508]">
      <div className="animate-pulse font-mono text-xs tracking-widest text-white/30">
        INITIALISING VIEWPORT…
      </div>
    </div>
  );
}
