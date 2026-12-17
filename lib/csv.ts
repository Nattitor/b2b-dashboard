import type { Transaction } from "./types";

export function csvCell(value: string | number): string {
  const raw = String(value);
  // Quoting alone does not neutralize spreadsheet formulas.
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildTransactionsCsv(rows: Transaction[]): string {
  const table = [
    [
      "Transaction ID",
      "Customer",
      "Email",
      "Plan",
      "Method",
      "Amount USD",
      "Status",
      "Notes",
      "Created UTC",
    ],
    ...rows.map((item) => [
      item.id,
      item.customer.name,
      item.customer.email,
      item.plan,
      item.payment_method,
      item.amount.toFixed(2),
      item.status === "Success" ? "Paid" : item.status,
      item.status_note,
      item.created_at,
    ]),
  ];
  return "\ufeff" + table.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
