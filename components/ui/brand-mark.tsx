export function BrandMark({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9.25"
        ry="4.2"
        transform="rotate(-28 12 12)"
        stroke="currentColor"
        strokeOpacity="0.72"
        strokeWidth="1"
      />
      <circle cx="12" cy="12" r="2.2" fill="#e2b872" />
      <circle cx="19.1" cy="8.2" r="1.35" fill="#f4f3ef" />
    </svg>
  );
}
