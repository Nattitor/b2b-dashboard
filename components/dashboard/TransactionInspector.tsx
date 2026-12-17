"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Mail,
  X,
} from "lucide-react";
import { formatDateTime, formatMoney, formatPeriodLabel } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import styles from "./TransactionInspector.module.css";

function CopyFieldButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      timerRef.current = setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("error");
    }
  }

  return (
    <div
      className={
        state === "error"
          ? "flex min-w-0 flex-wrap items-center gap-2"
          : "flex shrink-0 items-center gap-2"
      }
    >
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label}
        className="icon-button copy-id-btn shrink-0"
      >
        {state === "copied" ? (
          <Check
            className="size-4 text-[var(--status-paid-ink)]"
            aria-hidden="true"
          />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
      </button>
      <span className="sr-only" role="status">
        {state === "copied"
          ? `${value} copied to clipboard`
          : state === "error"
            ? "Copy unavailable. Select the value directly."
            : ""}
      </span>
      {state === "error" && (
        <span className="text-xs text-[var(--status-failed-ink)]">
          Copy unavailable — select text
        </span>
      )}
    </div>
  );
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "summary",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(",");

function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      !element.closest("[inert], [aria-hidden='true']") &&
      getComputedStyle(element).visibility !== "hidden" &&
      element.getClientRects().length > 0,
  );
}

function isPointInElement(
  clientX: number,
  clientY: number,
  element: HTMLElement,
): boolean {
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return true;
  return (
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

export interface TransactionInspectorProps {
  transaction: Transaction | null;
  transactions?: readonly Transaction[];
  onClose: () => void;
}

export function TransactionInspector({
  transaction,
  transactions,
  onClose,
}: TransactionInspectorProps) {
  if (!transaction) return null;

  return (
    <TransactionInspectorDialog
      transaction={transaction}
      transactions={transactions}
      onClose={onClose}
    />
  );
}

function TransactionInspectorDialog({
  transaction,
  transactions,
  onClose,
}: {
  transaction: Transaction;
  transactions?: readonly Transaction[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const pointerDownOutsideRef = useRef(false);
  const [selection, setSelection] = useState<{
    openedId: string;
    currentId: string;
    navigated: boolean;
  }>(() => ({
    openedId: transaction.id,
    currentId: transaction.id,
    navigated: false,
  }));

  // Keep the latest handler without re-running the open/close lifecycle on
  // every parent render (an inline onClose would otherwise restart the effect
  // and bounce focus back to the trigger while the inspector is open).
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const maybeDialog = dialogRef.current;
    if (!maybeDialog) return;
    const activeDialog: HTMLDialogElement = maybeDialog;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (!activeDialog.open) {
      if (typeof activeDialog.showModal === "function") {
        activeDialog.showModal();
      } else {
        activeDialog.setAttribute("open", "");
      }
    }
    (closeButtonRef.current ?? activeDialog).focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (event.key === "Escape") {
        // The dialog root also handles cancel; keep Escape owned by us.
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = getFocusable(activeDialog);
      const active = document.activeElement;
      if (focusable.length === 0) {
        event.preventDefault();
        activeDialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const index =
        active instanceof HTMLElement ? focusable.indexOf(active) : -1;

      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          last.focus();
        }
      } else if (index === -1 || index === focusable.length - 1) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (activeDialog.open) {
        if (typeof activeDialog.close === "function") activeDialog.close();
        else activeDialog.removeAttribute("open");
      }
      const previous = previousFocusRef.current;
      previousFocusRef.current = null;
      if (previous && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  // Light dismiss: a pointer gesture that starts and ends on the ::backdrop
  // outside the <dialog> bounding box closes the drawer. Clicking internal gaps,
  // padding, or dragging a selection out onto the backdrop will not close it.
  function handlePointerDown(event: ReactPointerEvent<HTMLDialogElement>) {
    const dialog = event.currentTarget;
    pointerDownOutsideRef.current =
      event.target === dialog &&
      !isPointInElement(event.clientX, event.clientY, dialog);
  }

  function handlePointerCancel() {
    pointerDownOutsideRef.current = false;
  }

  function handleClick(event: ReactMouseEvent<HTMLDialogElement>) {
    const dialog = event.currentTarget;
    const startedOutside = pointerDownOutsideRef.current;
    pointerDownOutsideRef.current = false;
    if (
      startedOutside &&
      event.detail > 0 &&
      event.target === dialog &&
      !isPointInElement(event.clientX, event.clientY, dialog)
    ) {
      onClose();
    }
  }

  const activeId =
    selection.openedId === transaction.id
      ? selection.currentId
      : transaction.id;
  const list = transactions ?? [];
  const matchedIndex = list.findIndex((item) => item.id === activeId);
  const activeIndex =
    matchedIndex >= 0
      ? matchedIndex
      : list.findIndex((item) => item.id === transaction.id);
  const activeTransaction = activeIndex >= 0 ? list[activeIndex] : transaction;
  const total = list.length;
  const showNavigation = total > 0 && activeIndex >= 0;
  const canGoPrev = showNavigation && activeIndex > 0;
  const canGoNext = showNavigation && activeIndex < total - 1;
  const hasNavigated =
    selection.openedId === transaction.id && selection.navigated;

  useEffect(() => {
    if (!hasNavigated) return;
    if (dialogRef.current) dialogRef.current.scrollTop = 0;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [activeTransaction.id, hasNavigated]);

  function stepTo(offset: -1 | 1) {
    const nextIndex = activeIndex + offset;
    if (nextIndex < 0 || nextIndex >= total) return;
    const target = list[nextIndex];
    if (!target) return;
    setSelection({
      openedId: transaction.id,
      currentId: target.id,
      navigated: true,
    });
  }

  const period = activeTransaction.created_at.slice(0, 7);
  const statusLabel =
    activeTransaction.status === "Success" ? "Paid" : activeTransaction.status;

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby="inspector-title"
      className="inspector-drawer"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
    >
      <div className="inspector-header">
        <div className="min-w-0">
          <h2
            id="inspector-title"
            className="text-lg font-semibold text-[var(--ink-primary)] [overflow-wrap:anywhere]"
          >
            {activeTransaction.customer.name}
          </h2>
          <p className="mono-ref mt-1 text-xs text-[var(--ink-muted)] [overflow-wrap:anywhere]">
            {activeTransaction.id}
          </p>
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close transaction inspector"
          className="icon-button shrink-0"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {showNavigation && (
        <>
          <nav aria-label="Transaction navigation" className={styles.navBar}>
            <button
              type="button"
              onClick={() => stepTo(-1)}
              aria-label="Previous transaction"
              aria-disabled={canGoPrev ? undefined : true}
              className={styles.navButton}
            >
              <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <p className={styles.position}>
              {activeIndex + 1} of {total}
            </p>
            <button
              type="button"
              onClick={() => stepTo(1)}
              aria-label="Next transaction"
              aria-disabled={canGoNext ? undefined : true}
              className={styles.navButton}
            >
              <span>Next</span>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </nav>
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {hasNavigated
              ? `${activeIndex + 1} of ${total}: ${activeTransaction.customer.name}, ${activeTransaction.id}`
              : ""}
          </span>
        </>
      )}

      <div ref={bodyRef} className="inspector-body min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Amount
            </p>
            <p className="tabular-nums mt-1 text-2xl font-semibold text-[var(--ink-primary)]">
              {formatMoney(activeTransaction.amount)}
            </p>
          </div>
          <StatusBadge status={activeTransaction.status} />
        </div>

        <div className="border-y border-[var(--border-subtle)] py-3 text-sm text-[var(--ink-secondary)]">
          <p className="font-medium text-[var(--ink-primary)]">
            Settlement note
          </p>
          <p className="mt-1 [overflow-wrap:anywhere]">
            {activeTransaction.status_note}
          </p>
        </div>

        <dl className="inspector-dl min-w-0">
          <div className="inspector-dl-row min-w-0">
            <dt className="shrink-0">Reference ID</dt>
            <dd className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
              <span className="mono-ref min-w-0 [overflow-wrap:anywhere]">
                {activeTransaction.id}
              </span>
              <CopyFieldButton
                key={`${activeTransaction.id}-ref`}
                value={activeTransaction.id}
                label={`Copy reference ${activeTransaction.id}`}
              />
            </dd>
          </div>
          <div className="inspector-dl-row min-w-0">
            <dt className="shrink-0">Billing contact</dt>
            <dd className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
              <a
                href={`mailto:${activeTransaction.customer.email}`}
                className="inline-flex min-w-0 items-start gap-1.5 text-right text-[var(--accent)] hover:underline [overflow-wrap:anywhere]"
              >
                <Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {activeTransaction.customer.email}
                </span>
              </a>
              <CopyFieldButton
                key={`${activeTransaction.id}-email`}
                value={activeTransaction.customer.email}
                label={`Copy email ${activeTransaction.customer.email}`}
              />
            </dd>
          </div>
          <div className="inspector-dl-row min-w-0">
            <dt className="shrink-0">Plan tier</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere]">
              {activeTransaction.plan}
            </dd>
          </div>
          <div className="inspector-dl-row min-w-0">
            <dt className="shrink-0">Payment rail</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere]">
              {activeTransaction.payment_method}
            </dd>
          </div>
          <div className="inspector-dl-row min-w-0">
            <dt className="shrink-0">Timestamp</dt>
            <dd className="tabular-nums min-w-0 [overflow-wrap:anywhere]">
              {formatDateTime(activeTransaction.created_at)}
            </dd>
          </div>
          <div className="inspector-dl-row min-w-0">
            <dt className="shrink-0">Currency</dt>
            <dd className="min-w-0">USD (Read-only)</dd>
          </div>
        </dl>

        <div className="mt-auto flex min-w-0 flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
          <Link
            href={`/transactions?q=${encodeURIComponent(activeTransaction.customer.name)}`}
            onClick={onClose}
            className="button-secondary min-w-0 justify-between gap-2 text-left"
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">
              All payments for {activeTransaction.customer.name}
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href={`/transactions?status=${activeTransaction.status}&period=${period}`}
            onClick={onClose}
            className="button-quiet min-w-0 justify-between gap-2 text-left"
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {statusLabel} payments in {formatPeriodLabel(period)}
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </dialog>
  );
}
