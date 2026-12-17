"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Download,
  Search,
  X,
} from "lucide-react";
import { ledgerSearchParams } from "@/lib/filters";
import { formatDate, formatMoney, formatPeriodLabel } from "@/lib/format";
import {
  ledgerPageSizes,
  type LedgerFilters,
  type LedgerPageSize,
  type LedgerResult,
  type Transaction,
} from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { TransactionInspector } from "./TransactionInspector";
import { cn } from "@/lib/utils";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function CopyId({
  id,
  onAnnounce,
}: {
  id: string;
  onAnnounce: (message: string) => void;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function copy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(id);
      setState("copied");
      onAnnounce(`Copied reference ${id}.`);
      timerRef.current = setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("error");
      onAnnounce("Copy unavailable. Select the reference ID directly.");
    }
  }

  return (
    <div className="ledger-ref-cell">
      <span className="mono-ref text-xs text-[var(--ink-secondary)]">{id}</span>
      <button
        type="button"
        className="icon-button copy-id-btn"
        aria-label={`Copy transaction ID ${id}`}
        onClick={copy}
      >
        {state === "copied" ? (
          <Check
            className="size-3.5 text-[var(--status-paid-ink)]"
            aria-hidden="true"
          />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
      {state === "error" && (
        <span className="text-xs text-[var(--status-failed-ink)]">
          Copy unavailable — select reference
        </span>
      )}
    </div>
  );
}

function SortIcon({
  column,
  filters,
}: {
  column: LedgerFilters["sortBy"];
  filters: LedgerFilters;
}) {
  const Icon =
    filters.sortBy !== column
      ? ArrowUpDown
      : filters.order === "asc"
        ? ArrowUp
        : ArrowDown;
  return <Icon className="size-3.5 shrink-0" aria-hidden="true" />;
}

export function DataTable({
  result,
  filters,
}: {
  result: LedgerResult;
  filters: LedgerFilters;
}) {
  const router = useRouter();
  const [draftQuery, setDraftQuery] = useState<{
    base: string;
    value: string;
  } | null>(null);
  const query =
    draftQuery && draftQuery.base === filters.query
      ? draftQuery.value
      : filters.query;
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [exporting, setExporting] = useState<"page" | "all" | null>(null);
  const [actionNotice, setActionNotice] = useState<string>("");
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, startTransition] = useTransition();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreExportFocusRef = useRef(false);
  const rowTriggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(min-width: 900px)");
    const sync = () => {
      setIsDesktop(media.matches);
      if (media.matches) setExportMenuOpen(false);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setExportMenuOpen(false);
        exportTriggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exportMenuOpen]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const menu = exportMenuRef.current?.querySelector<HTMLButtonElement>(
      '[role="menuitem"]:not(:disabled)',
    );
    menu?.focus();
  }, [exportMenuOpen]);

  useEffect(() => {
    if (exporting === null && restoreExportFocusRef.current) {
      restoreExportFocusRef.current = false;
      exportTriggerRef.current?.focus();
    }
  }, [exporting]);

  function announceAction(message: string) {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setActionNotice(message);
    noticeTimerRef.current = setTimeout(() => setActionNotice(""), 3000);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !selected &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  const totalPages = Math.max(
    1,
    Math.ceil(result.totalCount / result.pageSize),
  );
  const announcement = pending
    ? "Updating transactions…"
    : actionNotice ||
      `${result.totalCount} transactions found. Page ${result.page} of ${totalPages}.`;

  function href(patch: Partial<LedgerFilters>) {
    const params = ledgerSearchParams({
      ...filters,
      page: result.page,
      ...patch,
    });
    return `/transactions${params ? `?${params}` : ""}`;
  }

  function openInspector(transaction: Transaction, focusTrigger = false) {
    if (focusTrigger) {
      rowTriggerRefs.current
        .get(transaction.id)
        ?.focus({ preventScroll: true });
    }
    setSelected(transaction);
  }

  function handleRowClick(
    event: ReactMouseEvent<HTMLTableRowElement>,
    transaction: Transaction,
  ) {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest(
        'button, a, input, select, textarea, summary, [role="button"], [role="link"]',
      )
    ) {
      return;
    }
    const selection = window.getSelection();
    const hasRowSelection =
      selection &&
      !selection.isCollapsed &&
      selection.toString().trim().length > 0 &&
      ((selection.anchorNode &&
        event.currentTarget.contains(selection.anchorNode)) ||
        (selection.focusNode &&
          event.currentTarget.contains(selection.focusNode)));
    if (hasRowSelection) {
      return;
    }
    openInspector(transaction, true);
  }

  function change(patch: Partial<LedgerFilters>, replace = false) {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setActionNotice("");
    setExportMenuOpen(false);
    const target = href(patch);
    startTransition(() =>
      replace
        ? router.replace(target, { scroll: false })
        : router.push(target, { scroll: false }),
    );
  }

  function sort(column: LedgerFilters["sortBy"]) {
    change({
      page: 1,
      sortBy: column,
      order:
        filters.sortBy === column && filters.order === "desc" ? "asc" : "desc",
    });
  }

  function onExportMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      exportMenuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Tab") {
      if (event.shiftKey && current <= 0) {
        event.preventDefault();
        setExportMenuOpen(false);
        exportTriggerRef.current?.focus();
      } else if (!event.shiftKey && current === items.length - 1) {
        event.preventDefault();
        setExportMenuOpen(false);
        exportTriggerRef.current?.focus();
      }
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      items[(current + direction + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  async function exportCsv(scope: "page" | "all") {
    if (exportMenuOpen) {
      restoreExportFocusRef.current = true;
      setExportMenuOpen(false);
    }
    setExporting(scope);
    try {
      const params = ledgerSearchParams({ ...filters, page: result.page });
      const separator = params ? "&" : "";
      const response = await fetch(
        `/api/transactions/export?${params}${separator}scope=${scope}`,
      );
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download =
        scope === "all"
          ? "nattitor-transactions-filtered.csv"
          : `nattitor-transactions-page-${result.page}.csv`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const count = scope === "all" ? result.totalCount : result.data.length;
      announceAction(`Exported ${count} transactions to CSV.`);
    } catch {
      announceAction("CSV export failed. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  const hasActiveFilters = Boolean(
    filters.query || filters.status !== "All" || filters.period || filters.plan,
  );

  const activeSummaryParts: string[] = [];
  if (filters.query) activeSummaryParts.push(`query "${filters.query}"`);
  if (filters.status !== "All") {
    activeSummaryParts.push(
      `status ${filters.status === "Success" ? "Paid" : filters.status}`,
    );
  }
  if (filters.period) {
    activeSummaryParts.push(`period ${formatPeriodLabel(filters.period)}`);
  }
  if (filters.plan) activeSummaryParts.push(`plan ${filters.plan}`);

  return (
    <>
      <section
        className="surface-panel ledger-panel"
        aria-label="Transaction ledger"
        aria-busy={pending}
      >
        <div className="ledger-toolbar">
          <form
            className="ledger-search-form"
            role="search"
            aria-label="Filter ledger"
            onSubmit={(event) => {
              event.preventDefault();
              change({ page: 1, query: query.trim().slice(0, 100) });
            }}
          >
            <div
              className="ledger-search-field"
              data-has-value={query.length > 0 ? "true" : "false"}
            >
              <label htmlFor="ledger-query" className="sr-only">
                Search by transaction ID, customer or email
              </label>
              <Search
                className="global-search-icon size-4"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="ledger-query"
                type="search"
                value={query}
                maxLength={100}
                onChange={(event) => {
                  const next = event.target.value;
                  setDraftQuery({ base: filters.query, value: next });
                  if (next === "" && filters.query !== "") {
                    change({ query: "", page: 1 });
                  }
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Escape" &&
                    query.length > 0 &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    setDraftQuery(null);
                    if (filters.query !== "") {
                      change({ query: "", page: 1 });
                    }
                  }
                }}
                placeholder="ID, customer, email"
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  className="ledger-search-clear"
                  aria-label="Clear query"
                  onClick={() => {
                    setDraftQuery(null);
                    if (filters.query !== "") {
                      change({ query: "", page: 1 });
                    }
                    searchInputRef.current?.focus();
                  }}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="kbd-hint" aria-hidden="true">
                  /
                </kbd>
              )}
            </div>
            <button type="submit" className="button-primary shrink-0">
              Search
            </button>
          </form>

          <div className="ledger-selects">
            <label htmlFor="ledger-period" className="sr-only">
              Billing period
            </label>
            <select
              id="ledger-period"
              aria-label="Billing period"
              className="control-select"
              value={filters.period}
              onChange={(event) =>
                change({ page: 1, period: event.target.value })
              }
            >
              <option value="">All periods</option>
              {result.availablePeriods.map((period) => (
                <option key={period} value={period}>
                  {formatPeriodLabel(period)}
                </option>
              ))}
            </select>

            <label htmlFor="ledger-plan" className="sr-only">
              Plan
            </label>
            <select
              id="ledger-plan"
              aria-label="Plan"
              className="control-select"
              value={filters.plan}
              onChange={(event) =>
                change({ page: 1, plan: event.target.value })
              }
            >
              <option value="">All plans</option>
              {result.availablePlans.map((planName) => (
                <option key={planName} value={planName}>
                  {planName}
                </option>
              ))}
            </select>
          </div>

          {result.data.length > 0 && (
            <div className="ledger-export-group" ref={exportMenuRef}>
              {isDesktop ? (
                <>
                  <button
                    type="button"
                    onClick={() => exportCsv("page")}
                    disabled={pending || exporting !== null}
                    className="button-secondary"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    Export page ({result.data.length})
                  </button>
                  {result.totalCount > result.data.length && (
                    <button
                      type="button"
                      onClick={() => exportCsv("all")}
                      disabled={pending || exporting !== null}
                      className="button-quiet"
                    >
                      Export all ({result.totalCount})
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    ref={exportTriggerRef}
                    type="button"
                    aria-expanded={exportMenuOpen}
                    aria-haspopup="menu"
                    aria-controls="ledger-export-menu"
                    onClick={() => setExportMenuOpen((open) => !open)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown" && !exportMenuOpen) {
                        event.preventDefault();
                        setExportMenuOpen(true);
                      }
                    }}
                    disabled={pending || exporting !== null}
                    className="button-secondary ledger-export-trigger"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    Export CSV
                    <ChevronDown
                      className="size-4 ledger-export-chevron"
                      aria-hidden="true"
                    />
                  </button>
                  {exportMenuOpen && (
                    <div
                      id="ledger-export-menu"
                      role="menu"
                      aria-label="Export CSV"
                      className="ledger-export-menu"
                      onKeyDown={onExportMenuKeyDown}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => exportCsv("page")}
                        disabled={pending || exporting !== null}
                        className="ledger-export-item"
                      >
                        Export page ({result.data.length})
                      </button>
                      {result.totalCount > result.data.length && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => exportCsv("all")}
                          disabled={pending || exporting !== null}
                          className="ledger-export-item"
                        >
                          Export all ({result.totalCount})
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="ledger-status-bar">
          <div className="status-tabs" role="group" aria-label="Payment status">
            {(["All", "Success", "Pending", "Failed"] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={filters.status === status}
                  onClick={() => change({ page: 1, status })}
                  className={cn(
                    "status-tab",
                    filters.status === status && "selected",
                  )}
                >
                  <span>{status === "Success" ? "Paid" : status}</span>
                  <span className="status-count">
                    {result.statusCounts[status]}
                  </span>
                </button>
              ),
            )}
          </div>

          {result.data.length > 0 && (
            <div className="mobile-sort-wrap">
              <label htmlFor="mobile-sort" className="sr-only">
                Sort transactions
              </label>
              <select
                id="mobile-sort"
                aria-label="Sort transactions"
                className="control-select"
                value={`${filters.sortBy}:${filters.order}`}
                onChange={(event) => {
                  const [sortBy, order] = event.target.value.split(":");
                  change({
                    page: 1,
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
          )}
        </div>

        {hasActiveFilters && (
          <div className="active-filters-bar">
            <span className="font-medium text-[var(--ink-muted)]">
              Active filters:
            </span>
            {filters.query && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => {
                  setDraftQuery(null);
                  change({ query: "", page: 1 });
                }}
              >
                <span>Search: “{filters.query}”</span>
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            {filters.status !== "All" && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => change({ status: "All", page: 1 })}
              >
                <span>
                  Status:{" "}
                  {filters.status === "Success" ? "Paid" : filters.status}
                </span>
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            {filters.period && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => change({ period: "", page: 1 })}
              >
                <span>Period: {formatPeriodLabel(filters.period)}</span>
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            {filters.plan && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => change({ plan: "", page: 1 })}
              >
                <span>Plan: {filters.plan}</span>
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            {result.data.length > 0 && (
              <Link
                href="/transactions"
                onClick={() => setDraftQuery(null)}
                className="button-quiet ml-auto"
              >
                Reset all
              </Link>
            )}
          </div>
        )}

        <p
          role="status"
          aria-label="Ledger results"
          className="ledger-update-bar"
          data-updating={pending ? "true" : "false"}
        >
          {announcement}
        </p>

        {result.data.length > 0 ? (
          <div className={cn(pending && "opacity-60")}>
            <table className="ledger-table">
              <caption className="sr-only">
                Transactions in US dollars. Dates in UTC. Sort by amount or date
                using the column buttons.
              </caption>
              <colgroup>
                <col className="w-[26%]" />
                <col className="w-[20%]" />
                <col className="w-[15%]" />
                <col className="w-[13%]" />
                <col className="w-[12%]" />
                <col className="w-[14%]" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Reference</th>
                  <th scope="col">Plan / Rail</th>
                  <th
                    scope="col"
                    className="text-right"
                    aria-sort={
                      filters.sortBy === "amount"
                        ? filters.order === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button type="button" onClick={() => sort("amount")}>
                      Amount <SortIcon column="amount" filters={filters} />
                    </button>
                  </th>
                  <th scope="col">Status</th>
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
                    <button type="button" onClick={() => sort("created_at")}>
                      Date <SortIcon column="created_at" filters={filters} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((transaction) => {
                  const isSelected = selected?.id === transaction.id;
                  return (
                    <tr
                      key={transaction.id}
                      className="ledger-row"
                      data-selected={isSelected ? "true" : "false"}
                      onClick={(event) => handleRowClick(event, transaction)}
                    >
                      <td className="ledger-td-customer">
                        <button
                          ref={(node) => {
                            if (node) {
                              rowTriggerRefs.current.set(transaction.id, node);
                            } else {
                              rowTriggerRefs.current.delete(transaction.id);
                            }
                          }}
                          type="button"
                          aria-label={`Open transaction inspector for ${transaction.customer.name} — ${transaction.id}`}
                          aria-haspopup="dialog"
                          aria-expanded={isSelected}
                          onClick={() => openInspector(transaction, true)}
                          className="ledger-customer-btn ledger-customer-trigger"
                        >
                          <span>{transaction.customer.name}</span>
                          <ChevronRight
                            className="ledger-customer-chevron"
                            aria-hidden="true"
                          />
                        </button>
                        <span className="ledger-email block">
                          {transaction.customer.email}
                        </span>
                      </td>
                      <td className="ledger-td-ref">
                        <CopyId
                          id={transaction.id}
                          onAnnounce={announceAction}
                        />
                      </td>
                      <td className="ledger-td-plan">
                        <span className="font-medium text-[var(--ink-primary)]">
                          {transaction.plan}
                        </span>{" "}
                        <span className="text-xs text-[var(--ink-muted)]">
                          · {transaction.payment_method}
                        </span>
                      </td>
                      <td className="ledger-td-amount tabular-nums">
                        {formatMoney(transaction.amount)}
                      </td>
                      <td className="ledger-td-status">
                        <StatusBadge status={transaction.status} />
                      </td>
                      <td className="ledger-td-date tabular-nums whitespace-nowrap">
                        {formatDate(transaction.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Search
              className="size-7 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <h2>No matching transactions</h2>
            <p>
              {activeSummaryParts.length > 0
                ? `No records matched ${activeSummaryParts.join(", ")}.`
                : "No transactions match the current criteria."}
            </p>
            <Link
              href="/transactions"
              onClick={() => setDraftQuery(null)}
              className="button-secondary"
            >
              Reset all filters
            </Link>
          </div>
        )}

        {result.data.length > 0 && (
          <footer className="ledger-pagination">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <p className="tabular-nums">
                {`${(result.page - 1) * result.pageSize + 1}–${Math.min(result.page * result.pageSize, result.totalCount)} of ${result.totalCount} transactions`}
              </p>
              <label htmlFor="ledger-page-size" className="sr-only">
                Rows per page
              </label>
              <select
                id="ledger-page-size"
                aria-label="Rows per page"
                className="control-select"
                value={result.pageSize}
                onChange={(event) => {
                  const nextSize = Number(event.target.value) as LedgerPageSize;
                  change({ page: 1, pageSize: nextSize });
                }}
              >
                {ledgerPageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                className="icon-button"
                aria-label="First page"
                disabled={result.page <= 1}
                onClick={() => change({ page: 1 })}
              >
                <ChevronsLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Previous page"
                disabled={result.page <= 1}
                onClick={() => change({ page: result.page - 1 })}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <span className="tabular-nums min-w-12 sm:min-w-16 text-center text-sm font-medium text-[var(--ink-secondary)]">
                {result.page} / {totalPages}
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label="Next page"
                disabled={result.page >= totalPages}
                onClick={() => change({ page: result.page + 1 })}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Last page"
                disabled={result.page >= totalPages}
                onClick={() => change({ page: totalPages })}
              >
                <ChevronsRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </footer>
        )}
      </section>

      <TransactionInspector
        transaction={selected}
        transactions={result.data}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
