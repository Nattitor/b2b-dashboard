import { PERIOD_PATTERN } from "@/lib/filters";
import type { SearchParams } from "@/lib/types";

export const collectionStatuses = ["all", "Pending", "Failed"] as const;
export type CollectionStatus = (typeof collectionStatuses)[number];

export interface CollectionsFilters {
  period: string;
  status: CollectionStatus;
  sortBy: "created_at" | "amount";
  order: "asc" | "desc";
}

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export function parseCollectionsFilters(
  params: SearchParams,
  currentPeriod: string,
): CollectionsFilters {
  const rawPeriod = (first(params.period) ?? "").trim();
  const period =
    rawPeriod === "all"
      ? "all"
      : PERIOD_PATTERN.test(rawPeriod)
        ? rawPeriod
        : currentPeriod;

  const rawStatus = first(params.status);
  const status: CollectionStatus =
    rawStatus === "Pending" || rawStatus === "Failed" ? rawStatus : "all";

  const sortBy = first(params.sortBy) === "amount" ? "amount" : "created_at";
  const order = first(params.order) === "asc" ? "asc" : "desc";

  return { period, status, sortBy, order };
}

export function collectionsSearchParams(
  filters: CollectionsFilters,
  currentPeriod: string,
): string {
  const params = new URLSearchParams();
  if (filters.period !== currentPeriod) {
    params.set("period", filters.period);
  }
  if (filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters.sortBy !== "created_at") {
    params.set("sortBy", filters.sortBy);
  }
  if (filters.order !== "desc") {
    params.set("order", filters.order);
  }
  return params.toString();
}

export function collectionsHref(
  filters: CollectionsFilters,
  currentPeriod: string,
): string {
  const query = collectionsSearchParams(filters, currentPeriod);
  return `/collections${query ? `?${query}` : ""}`;
}
