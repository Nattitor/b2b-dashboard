import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
} from "lucide-react";
import { getDashboardSnapshot, getLedger, getLedgerExport } from "@/lib/data";
import { parseLedgerFilters } from "@/lib/filters";
import {
  formatCount,
  formatDate,
  formatMoney,
  formatPeriodLabel,
} from "@/lib/format";
import type { SearchParams, Transaction } from "@/lib/types";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { CollectionsControls } from "./CollectionsControls";
import {
  collectionsHref,
  parseCollectionsFilters,
  type CollectionsFilters,
} from "./filters";
import styles from "./collections.module.css";

export const revalidate = 0;
export const metadata: Metadata = { title: "Collections" };

function sumCents(transactions: Transaction[]): number {
  return transactions.reduce(
    (sum, transaction) => sum + Math.round(transaction.amount * 100),
    0,
  );
}

function sortCollections(
  transactions: Transaction[],
  sortBy: CollectionsFilters["sortBy"],
  order: CollectionsFilters["order"],
): Transaction[] {
  return [...transactions].sort((a, b) => {
    const primary =
      sortBy === "amount"
        ? a.amount - b.amount
        : Date.parse(a.created_at) - Date.parse(b.created_at);
    if (primary !== 0) {
      return order === "asc" ? primary : -primary;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

function SortHeaderIcon({
  column,
  filters,
}: {
  column: CollectionsFilters["sortBy"];
  filters: CollectionsFilters;
}) {
  const Icon =
    filters.sortBy !== column
      ? ArrowUpDown
      : filters.order === "asc"
        ? ArrowUp
        : ArrowDown;
  return <Icon className="size-3.5 shrink-0" aria-hidden="true" />;
}

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const snapshot = await getDashboardSnapshot();
  const currentPeriod = snapshot.asOf.slice(0, 7);
  const filters = parseCollectionsFilters(params, currentPeriod);
  const queryPeriod = filters.period === "all" ? "" : filters.period;

  const [pendingRows, failedRows, ledgerProbe] = await Promise.all([
    getLedgerExport(
      parseLedgerFilters({
        status: "Pending",
        period: queryPeriod,
        sortBy: filters.sortBy,
        order: filters.order,
      }),
    ),
    getLedgerExport(
      parseLedgerFilters({
        status: "Failed",
        period: queryPeriod,
        sortBy: filters.sortBy,
        order: filters.order,
      }),
    ),
    getLedger(parseLedgerFilters({})),
  ]);

  const pendingCents = sumCents(pendingRows);
  const failedCents = sumCents(failedRows);
  const atRiskCents = pendingCents + failedCents;
  const pendingCount = pendingRows.length;
  const failedCount = failedRows.length;
  const atRiskCount = pendingCount + failedCount;

  const visibleRows =
    filters.status === "Pending"
      ? pendingRows
      : filters.status === "Failed"
        ? failedRows
        : sortCollections(
            [...pendingRows, ...failedRows],
            filters.sortBy,
            filters.order,
          );

  const isAllPeriods = filters.period === "all";
  const isCurrentPeriod = filters.period === currentPeriod;
  const periodLabel = isAllPeriods
    ? "All periods"
    : formatPeriodLabel(filters.period);

  const availablePeriods = ledgerProbe.availablePeriods;
  const oldestPeriod = availablePeriods[availablePeriods.length - 1];
  const newestPeriod = availablePeriods[0];
  const allPeriodsRangeText =
    oldestPeriod && newestPeriod
      ? `${formatPeriodLabel(oldestPeriod)} – ${formatPeriodLabel(newestPeriod)}`
      : "all recorded periods";

  const sortToggleHref = (column: CollectionsFilters["sortBy"]) =>
    collectionsHref(
      {
        ...filters,
        sortBy: column,
        order:
          filters.sortBy === column && filters.order === "desc"
            ? "asc"
            : "desc",
      },
      currentPeriod,
    );

  const statusTabs: {
    key: CollectionsFilters["status"];
    label: string;
    count: number;
  }[] = [
    { key: "all", label: "All", count: atRiskCount },
    { key: "Pending", label: "Pending", count: pendingCount },
    { key: "Failed", label: "Failed", count: failedCount },
  ];

  return (
    <div className="page-container">
      <div className={`page-header ${styles.compactHeader}`}>
        <div>
          <h1 className="page-title">Collections</h1>
          <p className="page-subtitle">
            {isAllPeriods
              ? `Pending & failed across ${allPeriodsRangeText} (UTC).`
              : isCurrentPeriod
                ? `${periodLabel} through ${formatDate(snapshot.asOf)} (UTC) · Pending & failed.`
                : `${periodLabel} (UTC) · Pending & failed.`}
          </p>
        </div>
        <p className="page-meta">
          <span>USD · UTC</span>
        </p>
      </div>

      <section
        className={`surface-panel ${styles.summaryStrip}`}
        aria-label="Collection exposure summary"
      >
        <div className={`${styles.summaryCell} ${styles.summaryCellTotal}`}>
          <div className={styles.summaryHeader}>
            <span className={styles.summaryLabel}>At-risk receivables</span>
          </div>
          <p className={styles.summaryValue}>
            {formatMoney(atRiskCents / 100)}
          </p>
          <p className={styles.summaryNote}>
            {formatCount(atRiskCount)} unpaid ({formatCount(pendingCount)}{" "}
            pending + {formatCount(failedCount)} failed)
          </p>
        </div>

        <div className={`${styles.summaryCell} ${styles.summaryCellHalf}`}>
          <div className={styles.summaryHeader}>
            <StatusBadge status="Pending" />
          </div>
          <p className={styles.summaryValue}>
            {formatMoney(pendingCents / 100)}
          </p>
          <p className={styles.summaryNote}>
            {formatCount(pendingCount)}{" "}
            {pendingCount === 1 ? "payment" : "payments"}
          </p>
        </div>

        <div className={`${styles.summaryCell} ${styles.summaryCellHalf}`}>
          <div className={styles.summaryHeader}>
            <StatusBadge status="Failed" />
          </div>
          <p className={styles.summaryValue}>
            {formatMoney(failedCents / 100)}
          </p>
          <p className={styles.summaryNote}>
            {formatCount(failedCount)}{" "}
            {failedCount === 1 ? "payment" : "payments"}
          </p>
        </div>
      </section>

      <section
        className={`surface-panel ${styles.queuePanel}`}
        aria-label="Collections queue"
      >
        <div className={styles.toolbar}>
          <div
            className={styles.scopeGroup}
            role="group"
            aria-label="Temporal scope"
          >
            <Link
              href={collectionsHref(
                { ...filters, period: currentPeriod },
                currentPeriod,
              )}
              aria-current={isCurrentPeriod ? "true" : undefined}
              className={`${styles.scopeTab}${isCurrentPeriod ? ` ${styles.scopeTabSelected}` : ""}`}
            >
              Current month ({formatPeriodLabel(currentPeriod)})
            </Link>
            <Link
              href={collectionsHref(
                { ...filters, period: "all" },
                currentPeriod,
              )}
              aria-current={isAllPeriods ? "true" : undefined}
              className={`${styles.scopeTab}${isAllPeriods ? ` ${styles.scopeTabSelected}` : ""}`}
            >
              All periods
            </Link>
          </div>

          <CollectionsControls
            filters={filters}
            currentPeriod={currentPeriod}
            availablePeriods={availablePeriods}
          />
        </div>

        <div className={styles.statusBar}>
          <div
            className={styles.statusGroup}
            role="group"
            aria-label="Collection status"
          >
            {statusTabs.map((tab) => {
              const isSelected = filters.status === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={collectionsHref(
                    { ...filters, status: tab.key },
                    currentPeriod,
                  )}
                  aria-current={isSelected ? "true" : undefined}
                  className={`${styles.statusTab}${isSelected ? ` ${styles.statusTabSelected}` : ""}`}
                >
                  <span>{tab.label}</span>
                  <span className={styles.statusCount}>
                    {formatCount(tab.count)}
                  </span>
                </Link>
              );
            })}
          </div>

          <p
            className={styles.scopeMeta}
            role="status"
            aria-label="Queue summary"
          >
            {formatCount(visibleRows.length)}{" "}
            {filters.status === "all" ? "unpaid" : filters.status.toLowerCase()}{" "}
            · {isAllPeriods ? "All periods" : periodLabel}
          </p>
        </div>

        {visibleRows.length > 0 ? (
          <table className={styles.table}>
            <caption className="sr-only">
              Unpaid Pending and Failed receivables in US dollars and UTC dates.
              Select any payment reference to inspect the record in
              Transactions.
            </caption>
            <colgroup>
              <col className="w-[22%]" />
              <col className="w-[16%]" />
              <col className="w-[12%]" />
              <col className="w-[23%]" />
              <col className="w-[15%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Reference</th>
                <th scope="col">Status</th>
                <th scope="col">Settlement note</th>
                <th
                  scope="col"
                  aria-sort={
                    filters.sortBy === "created_at"
                      ? filters.order === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <Link
                    href={sortToggleHref("created_at")}
                    className={styles.sortHeaderLink}
                  >
                    Date / Plan{" "}
                    <SortHeaderIcon column="created_at" filters={filters} />
                  </Link>
                </th>
                <th
                  scope="col"
                  className={styles.colAmount}
                  aria-sort={
                    filters.sortBy === "amount"
                      ? filters.order === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <Link
                    href={sortToggleHref("amount")}
                    className={`${styles.sortHeaderLink} ${styles.sortHeaderRight}`}
                  >
                    Amount <SortHeaderIcon column="amount" filters={filters} />
                  </Link>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((transaction) => (
                <tr key={transaction.id}>
                  <td className={styles.tdCustomer}>
                    <p className={styles.customerName}>
                      {transaction.customer.name}
                    </p>
                    <p className={styles.customerEmail}>
                      {transaction.customer.email}
                    </p>
                  </td>
                  <td className={styles.tdRef}>
                    <Link
                      href={`/transactions?q=${encodeURIComponent(transaction.id)}`}
                      className={styles.refLink}
                    >
                      <span className="mono-ref">{transaction.id}</span>
                      <ArrowRight
                        className={styles.refIcon}
                        aria-hidden="true"
                      />
                    </Link>
                  </td>
                  <td className={styles.tdStatus}>
                    <StatusBadge status={transaction.status} />
                  </td>
                  <td className={styles.tdNote}>{transaction.status_note}</td>
                  <td className={`${styles.tdDate} tabular-nums`}>
                    <span>{formatDate(transaction.created_at)}</span>
                    <span className={styles.planDesktop}>
                      {transaction.plan} · {transaction.payment_method}
                    </span>
                  </td>
                  <td className={styles.tdPlan}>
                    {transaction.plan} · {transaction.payment_method}
                  </td>
                  <td className={`${styles.tdAmount} tabular-nums`}>
                    {formatMoney(transaction.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className={styles.emptyState}>
            <CheckCircle2
              className="size-7 text-[var(--status-paid-ink)]"
              aria-hidden="true"
            />
            <h2>
              {filters.status === "all"
                ? `No unpaid receivables in ${periodLabel}`
                : `No ${filters.status.toLowerCase()} payments in ${periodLabel}`}
            </h2>
            <p>
              {filters.status === "all"
                ? `There are no Pending or Failed transactions recorded for ${periodLabel}.`
                : `There are no ${filters.status.toLowerCase()} transactions in ${periodLabel}.`}
            </p>
            <div className={styles.emptyActions}>
              {filters.status !== "all" && (
                <Link
                  href={collectionsHref(
                    { ...filters, status: "all" },
                    currentPeriod,
                  )}
                  className="button-secondary"
                >
                  Show all unpaid ({formatCount(atRiskCount)})
                </Link>
              )}
              {!isAllPeriods && (
                <Link
                  href={collectionsHref(
                    { ...filters, period: "all", status: "all" },
                    currentPeriod,
                  )}
                  className="button-secondary"
                >
                  View all periods
                </Link>
              )}
              {!isCurrentPeriod && (
                <Link href="/collections" className="button-quiet">
                  Return to {formatPeriodLabel(currentPeriod)}
                </Link>
              )}
            </div>
          </div>
        )}

        <footer className={styles.queueFooter}>
          <span>
            Showing all {formatCount(visibleRows.length)} matching unpaid
            records (Pending &amp; Failed only). Select a reference ID to
            inspect in Transactions.
          </span>
          <div className={styles.footerLinks}>
            {(filters.status === "all" || filters.status === "Pending") && (
              <Link
                href={
                  isAllPeriods
                    ? "/transactions?status=Pending"
                    : `/transactions?status=Pending&period=${filters.period}`
                }
                className="text-link"
              >
                Open Pending in Transactions
              </Link>
            )}
            {(filters.status === "all" || filters.status === "Failed") && (
              <Link
                href={
                  isAllPeriods
                    ? "/transactions?status=Failed"
                    : `/transactions?status=Failed&period=${filters.period}`
                }
                className="text-link"
              >
                Open Failed in Transactions
              </Link>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}
