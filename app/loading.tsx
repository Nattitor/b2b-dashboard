export default function Loading() {
  return (
    <div
      className="page-container"
      role="status"
      aria-label="Loading dashboard"
    >
      <span className="sr-only">Loading dashboard…</span>
      <div aria-hidden="true">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="skeleton-block h-8 w-40" />
            <div className="skeleton-block h-4 w-72 max-w-full" />
          </div>
          <div className="skeleton-block h-4 w-48" />
        </div>

        <div className="surface-panel kpi-strip">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="kpi-cell">
              <div className="skeleton-block h-4 w-2/3" />
              <div className="skeleton-block my-3 h-7 w-3/4" />
              <div className="skeleton-block h-4 w-1/2" />
            </div>
          ))}
        </div>

        <div className="surface-panel my-5 p-4">
          <div className="skeleton-block h-11 w-full" />
        </div>

        <div className="overview-grid">
          <div className="surface-panel panel-section">
            <div className="skeleton-block h-72 w-full" />
          </div>
          <div className="surface-panel panel-section">
            <div className="skeleton-block h-72 w-full" />
          </div>
        </div>

        <div className="surface-panel recent-panel p-5">
          <div className="skeleton-block mb-4 h-6 w-48" />
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="skeleton-block h-11 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
