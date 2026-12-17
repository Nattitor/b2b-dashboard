import test from "node:test";
import assert from "node:assert/strict";
import { growth, ledgerSearchParams, parseLedgerFilters } from "../lib/filters";
import type { LedgerFilters } from "../lib/types";

test("parses and sanitizes page, pageSize, period, plan, and unsupported options", () => {
  assert.deepEqual(parseLedgerFilters({ page: "-2" }), {
    page: 1,
    pageSize: 10,
    sortBy: "created_at",
    order: "desc",
    query: "",
    status: "All",
    period: "",
    plan: "",
  });
  assert.equal(parseLedgerFilters({ page: "2.5" }).page, 1);
  assert.equal(parseLedgerFilters({ page: "Infinity" }).page, 1);
  assert.equal(parseLedgerFilters({ page: "100001" }).page, 100000);
  assert.equal(parseLedgerFilters({ page: ["3", "9"] }).page, 3);
  assert.equal(parseLedgerFilters({ pageSize: "25" }).pageSize, 25);
  assert.equal(parseLedgerFilters({ pageSize: "50" }).pageSize, 50);
  assert.equal(parseLedgerFilters({ pageSize: "15" }).pageSize, 10);
  assert.equal(parseLedgerFilters({ period: "2026-10" }).period, "2026-10");
  assert.equal(parseLedgerFilters({ period: "2026-13" }).period, "");
  assert.equal(parseLedgerFilters({ period: "not-a-month" }).period, "");
  assert.equal(parseLedgerFilters({ plan: "  Scale  " }).plan, "Scale");
  assert.equal(
    parseLedgerFilters({
      sortBy: "customer",
      order: "sideways",
      status: "Unknown",
    }).sortBy,
    "created_at",
  );
  assert.equal(
    parseLedgerFilters({ sortBy: "amount", order: "asc", status: "Unknown" })
      .status,
    "All",
  );
  assert.equal(
    parseLedgerFilters({ sortBy: "amount", order: "asc" }).sortBy,
    "amount",
  );
  assert.equal(parseLedgerFilters({ order: "asc" }).order, "asc");
});

test("trims and caps query and plan to 100 characters", () => {
  const parsed = parseLedgerFilters({
    q: `  ${"x".repeat(120)}  `,
    plan: `  ${"p".repeat(120)}  `,
  });
  assert.equal(parsed.query.length, 100);
  assert.equal(parsed.query, "x".repeat(100));
  assert.equal(parsed.plan.length, 100);
  assert.equal(
    parseLedgerFilters({ q: ["  exact  ", "ignored"] }).query,
    "exact",
  );
});

test("serializes only non-default ledger parameters with URL encoding", () => {
  const filters: LedgerFilters = {
    page: 4,
    pageSize: 25,
    sortBy: "amount",
    order: "asc",
    query: "Jane & Co",
    status: "Success",
    period: "2026-10",
    plan: "Scale",
  };
  assert.equal(
    ledgerSearchParams(filters),
    "q=Jane+%26+Co&status=Success&period=2026-10&plan=Scale&sortBy=amount&order=asc&pageSize=25&page=4",
  );
  assert.equal(
    ledgerSearchParams({
      page: 1,
      pageSize: 10,
      sortBy: "created_at",
      order: "desc",
      query: "",
      status: "All",
      period: "",
      plan: "",
    }),
    "",
  );
});

test("growth handles zero baseline without Infinity", () => {
  assert.equal(growth(10, 0), null);
  assert.equal(growth(0, 0), 0);
  assert.equal(growth(15, 10), 50);
});
