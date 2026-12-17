import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLedger } from "@/lib/data";
import { ledgerSearchParams, parseLedgerFilters } from "@/lib/filters";
import type { SearchParams } from "@/lib/types";
import { DataTable } from "@/components/dashboard/DataTable";

export const revalidate = 0;
export const metadata: Metadata = { title: "Transactions" };

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = parseLedgerFilters(params);
  const result = await getLedger(filters);
  const canonical = ledgerSearchParams({ ...filters, page: result.page });
  const incoming = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") incoming.set(key, value);
    else if (Array.isArray(value))
      value.forEach((item) => incoming.append(key, item));
  }
  if (incoming.toString() !== canonical) {
    redirect(`/transactions${canonical ? `?${canonical}` : ""}`);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">
            Search by reference, customer, or email; filter by status, billing
            period, or plan.
          </p>
        </div>
        <p className="page-meta">
          <span>USD · UTC · Local SQLite</span>
        </p>
      </div>

      <DataTable result={result} filters={filters} />
    </div>
  );
}
