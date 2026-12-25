"use client";

export function CanvasSkeleton() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#07080a]">
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        fill="none"
        className="text-[#f4f3ef]/35"
        aria-hidden="true"
      >
        <circle
          cx="22"
          cy="22"
          r="20"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeDasharray="2 3"
        />
        <circle
          cx="22"
          cy="22"
          r="12"
          stroke="currentColor"
          strokeWidth="0.75"
          opacity="0.55"
        />
        <circle cx="22" cy="22" r="2.5" fill="#e2b872" />
        <line
          x1="22"
          y1="0"
          x2="22"
          y2="44"
          stroke="currentColor"
          strokeWidth="0.5"
          opacity="0.25"
        />
        <line
          x1="0"
          y1="22"
          x2="44"
          y2="22"
          stroke="currentColor"
          strokeWidth="0.5"
          opacity="0.25"
        />
      </svg>
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#f4f3ef]/40">
        Calibrating viewport
      </p>
    </div>
  );
}
