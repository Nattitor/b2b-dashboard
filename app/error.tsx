"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, RefreshCw } from "lucide-react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error &&
    typeof error === "object" &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div className="page-container">
      <section
        className="surface-panel mx-auto my-12 flex max-w-xl flex-col items-start gap-4 p-7"
        role="alert"
      >
        <AlertTriangle
          className="size-7 text-[var(--status-pending-ink)]"
          aria-hidden="true"
        />
        <h1 className="text-xl font-semibold text-[var(--ink-primary)]">
          This view could not be loaded
        </h1>
        <p className="text-sm leading-6 text-[var(--ink-secondary)]">
          The local SQLite ledger did not respond as expected. No fallback
          values were substituted. Retry loading the view, or return to the
          overview.
        </p>
        {digest && (
          <p className="mono-ref text-xs text-[var(--ink-muted)]">
            Reference: {digest}
          </p>
        )}
        <div className="flex flex-wrap gap-3 pt-1">
          <button type="button" onClick={retry} className="button-secondary">
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className="button-quiet">
            Overview <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
