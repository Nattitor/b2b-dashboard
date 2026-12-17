import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-container">
      <section className="surface-panel mx-auto my-12 max-w-lg p-7">
        <h1 className="text-xl font-semibold text-[var(--ink-primary)]">
          This view isn’t in the workspace
        </h1>
        <p className="my-4 text-sm text-[var(--ink-secondary)]">
          Return to the overview or find a payment in the transaction ledger.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="button-secondary">
            Back to overview
          </Link>
          <Link href="/transactions" className="button-quiet">
            Transaction ledger
          </Link>
        </div>
      </section>
    </div>
  );
}
