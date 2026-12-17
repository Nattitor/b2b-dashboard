import type { NextRequest } from "next/server";
import { buildTransactionsCsv } from "@/lib/csv";
import { getLedger, getLedgerExport } from "@/lib/data";
import { parseLedgerFilters } from "@/lib/filters";
import type { SearchParams } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const params: SearchParams = {};
  for (const key of url.searchParams.keys()) {
    const values = url.searchParams.getAll(key);
    params[key] = values.length > 1 ? values : values[0];
  }
  const filters = parseLedgerFilters(params);
  const scope = url.searchParams.get("scope") === "all" ? "all" : "page";

  const rows =
    scope === "all"
      ? await getLedgerExport(filters)
      : (await getLedger(filters)).data;

  const csv = buildTransactionsCsv(rows);
  const suffix = scope === "all" ? "filtered" : `page-${filters.page}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nattitor-transactions-${suffix}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
