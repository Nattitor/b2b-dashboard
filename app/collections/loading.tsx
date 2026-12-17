export default function Loading() {
  return (
    <div
      className="page-container"
      role="status"
      aria-label="Loading collections"
    >
      <span className="sr-only">Loading collections…</span>
      <div aria-hidden="true">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
          <div className="space-y-2">
            <div className="skeleton-block h-8 w-40" />
            <div className="skeleton-block h-4 w-72 max-w-full" />
          </div>
          <div className="skeleton-block h-4 w-24" />
        </div>

        <div className="surface-panel mb-3 grid grid-cols-2 overflow-hidden sm:mb-5 md:grid-cols-3">
          <div className="col-span-2 space-y-2 border-b border-[var(--border-subtle)] p-3 md:col-span-1 md:border-r md:border-b-0 md:p-4">
            <div className="skeleton-block h-4 w-28" />
            <div className="skeleton-block h-7 w-32" />
            <div className="skeleton-block h-3.5 w-44" />
          </div>
          <div className="space-y-2 border-r border-[var(--border-subtle)] p-3 md:p-4">
            <div className="skeleton-block h-5 w-20" />
            <div className="skeleton-block h-6 w-24" />
            <div className="skeleton-block h-3.5 w-20" />
          </div>
          <div className="space-y-2 p-3 md:p-4">
            <div className="skeleton-block h-5 w-16" />
            <div className="skeleton-block h-6 w-20" />
            <div className="skeleton-block h-3.5 w-20" />
          </div>
        </div>

        <div className="surface-panel">
          <div className="grid grid-cols-2 gap-2 border-b border-[var(--border-subtle)] p-3 md:flex md:items-center">
            <div className="skeleton-block h-11 w-full md:w-44" />
            <div className="skeleton-block h-11 w-full md:w-36" />
          </div>
          <div className="flex gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="skeleton-block h-10 flex-1 md:w-24 md:flex-none"
              />
            ))}
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-4 py-3">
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
