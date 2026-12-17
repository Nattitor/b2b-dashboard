"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { TransactionInspector } from "./TransactionInspector";

export function RecentTransactions({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected =
    transactions.find((transaction) => transaction.id === selectedId) ?? null;

  return (
    <>
      <section
        className="surface-panel recent-panel"
        aria-labelledby="recent-heading"
      >
        <div className="panel-heading">
          <div>
            <h2 id="recent-heading" className="section-title">
              Recent transactions
            </h2>
            <p className="section-caption">
              Latest 5 movements · Select a row to inspect
            </p>
          </div>
          <Link href="/transactions" className="text-link">
            View ledger <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {transactions.length > 0 ? (
          <ul className="recent-list">
            {transactions.map((transaction) => {
              const isSelected = transaction.id === selectedId;
              return (
                <li key={transaction.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(transaction.id)}
                    aria-label={`Inspect transaction for ${transaction.customer.name} — ${transaction.id}`}
                    aria-haspopup="dialog"
                    aria-expanded={isSelected}
                    className={`recent-row-btn relative${isSelected ? " bg-[var(--bg-active)] motion-reduce:transition-none" : ""}`}
                  >
                    {/* Accent bar on the outer edge marks the row whose
                        inspector is currently open (aria-expanded on the
                        button carries the same state for assistive tech). */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[3px] bg-[var(--accent)] transition-opacity duration-150 motion-reduce:transition-none ${isSelected ? "opacity-100" : "opacity-0"}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="truncate font-medium text-[var(--ink-primary)]">
                          {transaction.customer.name}
                        </span>
                        <span className="mono-ref text-xs text-[var(--ink-muted)]">
                          {transaction.id}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {transaction.plan} · {transaction.payment_method} ·{" "}
                        {formatDate(transaction.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-5">
                      <span className="tabular-nums text-sm font-semibold text-[var(--ink-primary)]">
                        {formatMoney(transaction.amount)}
                      </span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={transaction.status} />
                        <ChevronRight
                          className={`size-4 shrink-0 text-[var(--accent)] transition-transform duration-150 motion-reduce:transition-none ${
                            isSelected ? "translate-x-0.5" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="p-5 text-sm text-[var(--ink-muted)]">
            No transactions recorded yet.
          </p>
        )}
      </section>

      <TransactionInspector
        transaction={selected}
        transactions={transactions}
        onClose={() => setSelectedId(null)}
      />
    </>
  );
}
