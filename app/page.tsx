import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { getDashboardSnapshot } from "@/lib/data";
import styles from "./customers.module.css";
import {
  formatCount,
  formatDate,
  formatMoney,
  formatMonth,
  formatMonthShort,
} from "@/lib/format";
import type { SearchParams } from "@/lib/types";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { RevenueChart } from "@/components/dashboard/RevenueChart";

export const revalidate = 0;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const rawRange = Array.isArray(params.range) ? params.range[0] : params.range;
  const initialRange = rawRange === "12" ? 12 : 6;
  const rawCustomers = Array.isArray(params.customers)
    ? params.customers[0]
    : params.customers;

  const data = await getDashboardSnapshot();
  const currentPeriod = data.asOf.slice(0, 7);
  const currentMonthName = formatMonth(data.asOf);
  const atRisk = data.pendingAmount + data.failedAmount;
  const backHref = initialRange === 12 ? "/?range=12" : "/";

  if (rawCustomers === "active") {
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Customers</h1>
            <p className="page-subtitle">
              Active accounts existing on or before {formatDate(data.asOf)}{" "}
              (UTC), counted once per customer.
            </p>
          </div>
          <p className="page-meta">
            <span>Snapshot · UTC · Local SQLite</span>
          </p>
        </div>

        <div className={styles.actions}>
          <Link href={backHref} className="button-secondary">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to overview
          </Link>
        </div>

        <section
          className={`surface-panel ${styles.panel}`}
          aria-labelledby="customers-heading"
        >
          <div className="panel-heading">
            <div>
              <h2 id="customers-heading" className="section-title tabular-nums">
                {formatCount(data.activeCustomers)} active customers
              </h2>
              <p className="section-caption tabular-nums">
                Showing {formatCount(data.activeCustomerList.length)} unique
                active accounts · Ordered by creation date
              </p>
            </div>
          </div>

          {data.activeCustomerList.length > 0 ? (
            <ul className={styles.list} aria-label="Active customers list">
              {data.activeCustomerList.map((customer) => (
                <li key={customer.id} className={styles.row}>
                  <Link
                    href={`/transactions?q=${encodeURIComponent(customer.email)}`}
                    aria-label={`All payments for ${customer.name} (${customer.email})`}
                    className={styles.rowLink}
                  >
                    <div className={styles.details}>
                      <div className={styles.identity}>
                        <p className={styles.name}>{customer.name}</p>
                        <p className={styles.email}>{customer.email}</p>
                      </div>
                      <p className={styles.created}>
                        Created {formatDate(customer.created_at)}
                      </p>
                    </div>
                    <ChevronRight
                      className={styles.chevron}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>
              No active customers in this snapshot.
            </p>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">
            {currentMonthName} collections and receivables through{" "}
            {formatDate(data.asOf)}.
          </p>
        </div>
        <p className="page-meta">
          <span>Month to date · USD · Local SQLite snapshot</span>
        </p>
      </div>

      <section
        className="surface-panel kpi-strip"
        aria-label="Key collection metrics"
      >
        <KpiCard
          title="Collected revenue"
          value={formatMoney(data.revenue)}
          growth={data.revenueGrowth}
          note="vs. prior MTD"
          href={`/transactions?status=Success&period=${currentPeriod}`}
        />
        <KpiCard
          title="Paid transactions"
          value={formatCount(data.successfulPayments)}
          growth={data.paymentGrowth}
          note="vs. prior MTD"
          href={`/transactions?status=Success&period=${currentPeriod}`}
        />
        <KpiCard
          title="Active customers"
          value={formatCount(data.activeCustomers)}
          note={`${formatCount(data.newCustomers)} new accounts in ${formatMonthShort(data.asOf)}`}
          href={
            initialRange === 12
              ? "/?range=12&customers=active"
              : "/?customers=active"
          }
        />
        <KpiCard
          title="Payment success rate"
          value={`${data.successRate.toFixed(1)}%`}
          growth={data.rateChange}
          suffix=" pp"
          note="vs. prior MTD"
          href={`/transactions?period=${currentPeriod}`}
        />
      </section>

      <section
        id="collection-watch"
        className={`collection-watch${atRisk === 0 ? " watch-clear" : ""}`}
        aria-labelledby="watch-heading"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="watch-icon-badge" aria-hidden="true">
            {atRisk > 0 ? (
              <AlertCircle className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </div>
          <div className="min-w-0">
            <h2 id="watch-heading" className="watch-title tabular-nums">
              {atRisk > 0
                ? `${formatMoney(atRisk)} in ${currentMonthName} requires collection follow-up`
                : `All ${currentMonthName} receivables settled`}
            </h2>
            <p className="watch-detail tabular-nums">
              {data.pendingCount} pending ({formatMoney(data.pendingAmount)}) ·{" "}
              {data.failedCount} failed ({formatMoney(data.failedAmount)}) in{" "}
              {currentMonthName}.
            </p>
          </div>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap gap-2">
          <Link
            href={`/transactions?status=Pending&period=${currentPeriod}`}
            className="button-secondary"
          >
            Review pending ({data.pendingCount}){" "}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href={`/transactions?status=Failed&period=${currentPeriod}`}
            className="button-quiet"
          >
            View failed ({data.failedCount})
          </Link>
        </div>
      </section>

      <div className="overview-grid">
        <RevenueChart
          data={data.chart}
          asOf={data.asOf}
          initialRange={initialRange}
        />

        <section
          className="surface-panel panel-section"
          aria-labelledby="plan-heading"
        >
          <h2 id="plan-heading" className="section-title">
            Revenue by plan
          </h2>
          <p className="section-caption">
            Share of paid revenue in {currentMonthName}
          </p>

          {data.plans.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--ink-muted)]">
              No settled collections in {currentMonthName}.
            </p>
          ) : (
            <>
              <div
                className="plan-stack-bar"
                role="img"
                aria-label={data.plans
                  .map((plan) => {
                    const share = data.revenue
                      ? (plan.revenue / data.revenue) * 100
                      : 0;
                    return `${plan.name} ${share.toFixed(1)}%`;
                  })
                  .join(", ")}
              >
                {data.plans.map((plan, index) => {
                  const share = data.revenue
                    ? (plan.revenue / data.revenue) * 100
                    : 0;
                  return (
                    <span
                      key={plan.name}
                      className={`plan-stack-segment plan-color-${index % 4}`}
                      style={{ width: `${share}%` }}
                    />
                  );
                })}
              </div>

              <div className="mt-2">
                {data.plans.map((plan, index) => {
                  const share = data.revenue
                    ? (plan.revenue / data.revenue) * 100
                    : 0;
                  return (
                    <Link
                      key={plan.name}
                      href={`/transactions?plan=${encodeURIComponent(plan.name)}&status=Success&period=${currentPeriod}`}
                      className="plan-row-link"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`plan-swatch plan-color-${index % 4}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block font-medium text-[var(--ink-primary)]">
                            {plan.name}
                          </span>
                          <span className="tabular-nums block text-xs text-[var(--ink-muted)]">
                            {formatCount(plan.transactions)} paid{" "}
                            {plan.transactions === 1
                              ? "transaction"
                              : "transactions"}
                          </span>
                        </div>
                      </div>
                      <div className="tabular-nums text-right">
                        <span className="block font-semibold text-[var(--ink-primary)]">
                          {formatMoney(plan.revenue)}
                        </span>
                        <span className="block text-xs text-[var(--ink-muted)]">
                          {share.toFixed(1)}%
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      <RecentTransactions transactions={data.recentTransactions} />

      <details className="methodology-details methodology-note">
        <summary>Methodology and scope</summary>
        <p className="mt-1 max-w-2xl text-sm text-[var(--ink-muted)]">
          Month-to-date comparisons measure the same elapsed UTC duration in the
          prior month, capped at that month&apos;s end. Paid revenue reflects
          settled transactions only and is not MRR. Active customers are unique
          customer accounts with status Active created on or before the snapshot
          date. This workspace is read-only and backed by synthetic SQLite
          fixtures.
        </p>
      </details>
    </div>
  );
}
