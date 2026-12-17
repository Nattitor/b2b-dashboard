"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney, formatMonth, formatMonthAxis } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ChartPoint } from "@/lib/types";

function computeNiceScale(maxValue: number) {
  const safeMax = Math.max(maxValue, 100);
  const rawStep = safeMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const fraction = rawStep / magnitude;
  const niceFractions = [1, 1.5, 2, 2.5, 4, 5, 8, 10];
  const niceFraction =
    niceFractions.find((candidate) => candidate >= fraction) ?? 10;
  const step = niceFraction * magnitude;
  const maxTick = step * 4;
  const ticks = [4, 3, 2, 1, 0].map((multiplier) => step * multiplier);
  return { maxTick, ticks };
}

function formatAxisDollar(value: number): string {
  if (value === 0) return "$0";
  if (value >= 1000) {
    const thousands = value / 1000;
    return Number.isInteger(thousands)
      ? `$${thousands}k`
      : `$${thousands.toFixed(1)}k`;
  }
  return `$${Math.round(value)}`;
}

export function RevenueChart({
  data,
  asOf,
  initialRange = 6,
}: {
  data: ChartPoint[];
  asOf: string;
  initialRange?: 6 | 12;
}) {
  const [range, setRange] = useState<6 | 12>(initialRange);
  const visible = data.slice(-range);
  const total = visible.reduce((sum, point) => sum + point.revenue, 0);
  const maxRevenue = Math.max(...visible.map((point) => point.revenue), 0);
  const { maxTick, ticks } = computeNiceScale(maxRevenue);
  const currentPeriod = asOf.slice(0, 7);

  function selectRange(months: 6 | 12) {
    setRange(months);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (months === 12) url.searchParams.set("range", "12");
      else url.searchParams.delete("range");
      window.history.replaceState(
        null,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
  }

  return (
    <section
      className="surface-panel panel-section"
      aria-labelledby="revenue-heading"
    >
      <div className="panel-header-row">
        <div>
          <h2 id="revenue-heading" className="section-title">
            Monthly collected revenue
          </h2>
          <p className="section-caption">
            Paid transactions in USD (UTC) · Select a bar to open that month
          </p>
        </div>
        <div
          className="range-tabs"
          role="group"
          aria-label="Revenue chart period"
        >
          {([6, 12] as const).map((months) => (
            <button
              key={months}
              type="button"
              aria-pressed={range === months}
              onClick={() => selectRange(months)}
              className={cn(range === months && "selected")}
            >
              {months} months
            </button>
          ))}
        </div>
      </div>

      <div className="chart-summary-value">
        <p className="chart-total tabular-nums">{formatMoney(total)}</p>
        <span className="text-sm text-[var(--ink-muted)]">
          paid across {range} months
        </span>
      </div>

      <figure className="native-chart-wrap" aria-labelledby="revenue-heading">
        <figcaption className="sr-only">
          Monthly paid revenue for the last {range} months, totaling{" "}
          {formatMoney(total)}. Exact values follow in the monthly data table.
        </figcaption>

        <div className="native-chart-plot">
          <div className="native-y-axis" aria-hidden="true">
            {ticks.map((tick) => (
              <span key={tick}>{formatAxisDollar(tick)}</span>
            ))}
          </div>

          <div className="native-bars-stage">
            <div className="native-gridlines" aria-hidden="true">
              {ticks.map((tick) => (
                <div key={tick} className="native-gridline" />
              ))}
            </div>

            <div className="native-bars-row">
              {visible.map((point, index) => {
                const period = point.date.slice(0, 7);
                const isMtd = period === currentPeriod;
                const heightPct =
                  maxTick > 0
                    ? Math.min(100, (point.revenue / maxTick) * 100)
                    : 0;
                const fullMonth = formatMonth(point.date);
                const shortLabel = formatMonthAxis(
                  point.date,
                  range === 12,
                  index === 0,
                );
                return (
                  <div key={point.date} className="native-bar-col">
                    <Link
                      href={`/transactions?status=Success&period=${period}`}
                      aria-label={`${fullMonth}${isMtd ? " (month to date)" : ""}: ${formatMoney(point.revenue)}. View paid transactions.`}
                      className="native-bar-link"
                    >
                      <span className="native-bar-tooltip tabular-nums">
                        <strong>{fullMonth}</strong>
                        {isMtd ? " (MTD)" : ""} · Paid:{" "}
                        {formatMoney(point.revenue)}
                      </span>
                      <span
                        className={cn("native-bar-fill", isMtd && "is-mtd")}
                        style={{ height: `${heightPct}%` }}
                      />
                    </Link>
                    <span className="native-x-label">{shortLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </figure>

      <div className="chart-legend-row">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span className="legend-swatch" aria-hidden="true" />
            <span>Paid · closed month</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="legend-swatch is-mtd" aria-hidden="true" />
            <span>Paid · current month to date</span>
          </span>
        </div>
      </div>

      <details className="data-details">
        <summary>View monthly data</summary>
        <table>
          <caption className="sr-only">
            Monthly paid revenue in US dollars
          </caption>
          <thead>
            <tr>
              <th scope="col" className="text-left">
                Month
              </th>
              <th scope="col" className="text-right">
                Paid
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((point) => {
              const isMtd = point.date.slice(0, 7) === currentPeriod;
              return (
                <tr key={point.date}>
                  <th
                    scope="row"
                    className="text-left font-normal text-[var(--ink-secondary)]"
                  >
                    {formatMonth(point.date)}
                    {isMtd ? " (MTD)" : ""}
                  </th>
                  <td className="text-right tabular-nums font-medium text-[var(--ink-primary)]">
                    {formatMoney(point.revenue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </section>
  );
}
