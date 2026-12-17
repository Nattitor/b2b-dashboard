"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { formatPeriodLabel } from "@/lib/format";
import { collectionsHref, type CollectionsFilters } from "./filters";
import styles from "./collections.module.css";

interface CollectionsControlsProps {
  filters: CollectionsFilters;
  currentPeriod: string;
  availablePeriods: string[];
}

export function CollectionsControls({
  filters,
  currentPeriod,
  availablePeriods,
}: CollectionsControlsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const periodOptions =
    filters.period !== "all" && !availablePeriods.includes(filters.period)
      ? [filters.period, ...availablePeriods]
      : availablePeriods;

  function navigate(patch: Partial<CollectionsFilters>) {
    const target = collectionsHref({ ...filters, ...patch }, currentPeriod);
    startTransition(() => {
      router.push(target, { scroll: false });
    });
  }

  return (
    <div
      className={styles.selectControls}
      data-pending={pending ? "true" : "false"}
    >
      <div className={styles.selectField}>
        <label htmlFor="collections-period" className="sr-only">
          Billing period
        </label>
        <select
          id="collections-period"
          aria-label="Billing period"
          className="control-select"
          value={filters.period}
          disabled={pending}
          onChange={(event) => navigate({ period: event.target.value })}
        >
          <option value="all">All periods</option>
          {periodOptions.map((period) => (
            <option key={period} value={period}>
              {formatPeriodLabel(period)}
              {period === currentPeriod ? " (MTD)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.selectField}>
        <label htmlFor="collections-sort" className="sr-only">
          Sort collections
        </label>
        <select
          id="collections-sort"
          aria-label="Sort collections"
          className="control-select"
          value={`${filters.sortBy}:${filters.order}`}
          disabled={pending}
          onChange={(event) => {
            const [sortBy, order] = event.target.value.split(":");
            navigate({
              sortBy: sortBy === "amount" ? "amount" : "created_at",
              order: order === "asc" ? "asc" : "desc",
            });
          }}
        >
          <option value="created_at:desc">Newest first</option>
          <option value="created_at:asc">Oldest first</option>
          <option value="amount:desc">Highest amount</option>
          <option value="amount:asc">Lowest amount</option>
        </select>
      </div>
    </div>
  );
}
