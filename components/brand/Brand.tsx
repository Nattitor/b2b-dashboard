type BrandProps = {
  compact?: boolean;
  className?: string;
};

export function Brand({ compact = false, className = "" }: BrandProps) {
  return (
    <span className={`flex min-w-0 items-center gap-2.5 ${className}`.trim()}>
      <svg
        className="size-9 shrink-0"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="8"
          fill="var(--bg-subtle)"
          stroke="var(--border-subtle)"
          strokeWidth="1.5"
        />
        <path
          d="M11 29V11L29 29V11"
          stroke="var(--accent)"
          strokeWidth="3.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M11 23.5L20.2 14.3"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="square"
          opacity=".7"
        />
      </svg>
      {!compact && (
        <span className="brand-wordmark">
          <span className="brand-name">Nattitor</span>
          <span className="brand-sub">Operations</span>
        </span>
      )}
    </span>
  );
}
