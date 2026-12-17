import { PERIOD_PATTERN } from "./filters";
import {
  ledgerPageSizes,
  paymentMethods,
  transactionStatuses,
  type DashboardSnapshot,
  type LedgerPageSize,
  type LedgerResult,
  type Transaction,
} from "./types";

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid data response");
  return value as Record<string, unknown>;
}
function number(value: unknown, signed = false): number {
  const result =
    typeof value === "string" && value.trim() ? Number(value) : value;
  if (
    typeof result !== "number" ||
    !Number.isFinite(result) ||
    (!signed && result < 0)
  )
    throw new Error("Invalid numeric data");
  return result;
}
function text(value: unknown, maximum = 255): string {
  if (typeof value !== "string" || value.length > maximum)
    throw new Error("Invalid text data");
  return value;
}
function date(value: unknown): string {
  const result = text(value, 40);
  if (!Number.isFinite(Date.parse(result)))
    throw new Error("Invalid date data");
  return new Date(result).toISOString();
}
function list(value: unknown, maximum: number): unknown[] {
  if (!Array.isArray(value) || value.length > maximum)
    throw new Error("Invalid list data");
  return value;
}
export function parseTransaction(value: unknown): Transaction {
  const row = object(value);
  const customer = object(row.customer);
  const status = transactionStatuses.find((item) => item === row.status);
  if (!status) throw new Error("Invalid transaction status");
  const paymentMethod = paymentMethods.find(
    (item) => item === row.payment_method,
  );
  if (!paymentMethod) throw new Error("Invalid payment method");
  return {
    id: text(row.id, 64),
    amount: number(row.amount),
    status,
    payment_method: paymentMethod,
    status_note: text(row.status_note, 200),
    created_at: date(row.created_at),
    customer: { name: text(customer.name), email: text(customer.email) },
    plan: text(row.plan, 100),
  };
}
export function parseLedgerResult(value: unknown): LedgerResult {
  const row = object(value);
  const pageSize = number(row.pageSize);
  if (
    !Number.isSafeInteger(pageSize) ||
    !ledgerPageSizes.includes(pageSize as LedgerPageSize)
  ) {
    throw new Error("Invalid pagination data");
  }
  const countsRow = object(row.statusCounts);
  const statusCounts = {
    All: number(countsRow.All),
    Success: number(countsRow.Success),
    Pending: number(countsRow.Pending),
    Failed: number(countsRow.Failed),
  };
  if (
    ![
      statusCounts.All,
      statusCounts.Success,
      statusCounts.Pending,
      statusCounts.Failed,
    ].every(Number.isSafeInteger)
  ) {
    throw new Error("Invalid status counts");
  }
  const result: LedgerResult = {
    data: list(row.data, pageSize).map(parseTransaction),
    totalCount: number(row.totalCount),
    page: number(row.page),
    pageSize: pageSize as LedgerPageSize,
    statusCounts,
    availablePeriods: list(row.availablePeriods, 120).map((item) => {
      const period = text(item, 7);
      if (!PERIOD_PATTERN.test(period)) throw new Error("Invalid period data");
      return period;
    }),
    availablePlans: list(row.availablePlans, 100).map((item) =>
      text(item, 100),
    ),
  };
  if (
    ![result.totalCount, result.page].every(Number.isSafeInteger) ||
    result.page < 1
  )
    throw new Error("Invalid pagination data");
  return result;
}
export function parseSnapshot(value: unknown): DashboardSnapshot {
  const row = object(value);
  const nullableGrowth = (value: unknown) =>
    value === null ? null : number(value, true);
  const asOf = date(row.asOf);
  const activeCustomers = number(row.activeCustomers);
  if (!Number.isSafeInteger(activeCustomers)) {
    throw new Error("Invalid active customer count");
  }
  const seenCustomerIds = new Set<string>();
  const activeCustomerList = list(row.activeCustomerList, 100_000).map(
    (item) => {
      const customer = object(item);
      const id = text(customer.id, 64);
      if (seenCustomerIds.has(id)) {
        throw new Error("Duplicate active customer");
      }
      seenCustomerIds.add(id);
      const status = text(customer.status, 16);
      if (status !== "Active") {
        throw new Error("Invalid active customer status");
      }
      const createdAt = date(customer.created_at);
      if (createdAt > asOf) {
        throw new Error("Invalid active customer date");
      }
      return {
        id,
        name: text(customer.name),
        email: text(customer.email),
        created_at: createdAt,
        status: "Active" as const,
      };
    },
  );
  if (activeCustomerList.length !== activeCustomers) {
    throw new Error("Active customer count mismatch");
  }
  return {
    asOf,
    revenue: number(row.revenue),
    revenueGrowth: nullableGrowth(row.revenueGrowth),
    successfulPayments: number(row.successfulPayments),
    paymentGrowth: nullableGrowth(row.paymentGrowth),
    activeCustomers,
    activeCustomerList,
    newCustomers: number(row.newCustomers),
    successRate: number(row.successRate),
    rateChange: number(row.rateChange, true),
    pendingAmount: number(row.pendingAmount),
    pendingCount: number(row.pendingCount),
    failedAmount: number(row.failedAmount),
    failedCount: number(row.failedCount),
    chart: list(row.chart, 12).map((value) => {
      const point = object(value);
      return { date: date(point.date), revenue: number(point.revenue) };
    }),
    plans: list(row.plans, 100).map((value) => {
      const plan = object(value);
      return {
        name: text(plan.name, 100),
        revenue: number(plan.revenue),
        transactions: number(plan.transactions),
      };
    }),
    recentTransactions: list(row.recentTransactions, 5).map(parseTransaction),
  };
}
