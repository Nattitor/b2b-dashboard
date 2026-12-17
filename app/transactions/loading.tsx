export default function Loading() {
  return (
    <div
      className="page-container"
      role="status"
      aria-label="Loading transactions"
    >
      <span className="sr-only">Loading transactions…</span>
      <div aria-hidden="true">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="skeleton-block h-8 w-44" />
            <div className="skeleton-block h-4 w-80 max-w-full" />
          </div>
          <div className="skeleton-block h-4 w-36" />
        </div>

        <div className="surface-panel ledger-panel">
          <div className="flex flex-wrap gap-3 border-b border-[var(--border-subtle)] p-4">
            <div className="skeleton-block h-11 flex-1 min-w-48" />
            <div className="skeleton-block h-11 w-36" />
            <div className="skeleton-block h-11 w-32" />
          </div>
          <div className="flex gap-2 border-b border-[var(--border-subtle)] px-5 py-3">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="skeleton-block h-10 w-20" />
            ))}
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {Array.from({ length: 10 }, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-3.5">
                <div className="skeleton-block h-5 w-1/3" />
                <div className="skeleton-block h-5 w-1/4" />
                <div className="skeleton-block ml-auto h-5 w-20" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
