import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ledgerRows = (page: Page) => page.locator(".ledger-table tbody tr");

async function waitForLedger(page: Page) {
  await expect(
    page.getByRole("region", { name: "Transaction ledger" }),
  ).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Ledger results" }),
  ).toContainText(/transactions found|Updating transactions/);
  await expect(
    page.getByRole("status", { name: "Ledger results" }),
  ).not.toContainText("Updating transactions");
}

async function goLedger(page: Page, query = "") {
  await page.goto(`/transactions${query}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Transactions" }),
  ).toBeVisible();
  await waitForLedger(page);
}

test.describe("dashboard and transaction ledger", () => {
  test("overview content, chart range, plan drilldown, and no browser errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Overview" }),
    ).toBeVisible();

    for (const name of [
      "Collected revenue",
      "Paid transactions",
      "Active customers",
      "Payment success rate",
    ]) {
      await expect(
        page.locator(".kpi-strip").getByText(name, { exact: true }),
      ).toBeVisible();
    }

    const paidKpi = page.locator(".kpi-strip a", {
      hasText: "Paid transactions",
    });
    const paidKpiCount = Number(
      (await paidKpi.locator(".kpi-number").innerText()).replace(/,/g, ""),
    );
    expect(paidKpiCount).toBeGreaterThan(0);

    await expect(page.locator(".native-bar-col")).toHaveCount(6);
    const details = page
      .locator("details")
      .filter({ has: page.getByText("View monthly data") });
    await details.locator("summary").click();
    await expect(details.locator("tbody tr")).toHaveCount(6);

    await page
      .getByRole("group", { name: "Revenue chart period" })
      .getByRole("button", { name: "12 months" })
      .click();
    await expect(page).toHaveURL(/\?range=12/);
    await expect(page.locator(".native-bar-col")).toHaveCount(12);
    await expect(details.locator("tbody tr")).toHaveCount(12);

    await paidKpi.click();
    await expect(page).toHaveURL(
      /\/transactions\?status=Success&period=2026-10/,
    );
    await waitForLedger(page);
    await expect(page.getByRole("button", { name: /^Paid/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      page.getByRole("status", { name: "Ledger results" }),
    ).toContainText(`${paidKpiCount} transactions found.`);

    expect(errors).toEqual([]);
  });

  test("active customers KPI reconciles to a unique active customer list", async ({
    page,
  }) => {
    await page.goto("/?range=12");
    const activeKpi = page.locator(".kpi-strip a", {
      hasText: "Active customers",
    });
    const expectedCount = Number(
      (await activeKpi.locator(".kpi-number").innerText()).replace(/,/g, ""),
    );
    expect(expectedCount).toBeGreaterThan(0);

    await activeKpi.click();
    await expect(page).toHaveURL(/\/\?range=12&customers=active/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Customers" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: `${expectedCount} active customers`,
      }),
    ).toBeVisible();

    const rows = page
      .getByRole("list", { name: "Active customers list" })
      .locator("> li");
    await expect(rows).toHaveCount(expectedCount);

    const rowMeta = await rows.evaluateAll((items) =>
      items.map((item) => {
        const ps = item.querySelectorAll("p");
        const anchor = item.querySelector("a");
        return {
          name: ps[0]?.textContent?.trim() ?? "",
          email: ps[1]?.textContent?.trim() ?? "",
          href: anchor?.getAttribute("href") ?? "",
          ariaLabel: anchor?.getAttribute("aria-label") ?? "",
        };
      }),
    );
    const emails = rowMeta.map((row) => row.email);
    expect(emails.every((email) => email.length > 0)).toBe(true);
    expect(new Set(emails).size).toBe(expectedCount);
    expect(rowMeta.map((row) => row.href)).toEqual(
      emails.map((email) => `/transactions?q=${encodeURIComponent(email)}`),
    );
    expect(rowMeta.map((row) => row.ariaLabel)).toEqual(
      rowMeta.map((row) => `All payments for ${row.name} (${row.email})`),
    );

    const firstEmail = emails[0];
    await rows.first().locator("> a").click();
    await expect(page).toHaveURL(
      new RegExp(
        `/transactions\\?q=${encodeURIComponent(firstEmail).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      ),
    );
    await waitForLedger(page);
    const filteredCount = await ledgerRows(page).count();
    expect(filteredCount).toBeGreaterThan(0);
    for (let i = 0; i < filteredCount; i++) {
      await expect(ledgerRows(page).nth(i)).toContainText(firstEmail);
    }

    await page.goBack();
    await expect(page).toHaveURL(/\/\?range=12&customers=active/);
    await page.getByRole("link", { name: "Back to overview" }).click();
    await expect(page).toHaveURL(/\/\?range=12$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Overview" }),
    ).toBeVisible();
  });

  test("collection watch links select scoped current-month ledger states", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Review pending/ }).click();
    await expect(page).toHaveURL(/status=Pending/);
    await expect(page).toHaveURL(/period=2026-10/);
    await expect(
      page.getByRole("button", { name: /^Pending/ }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/");
    await page.getByRole("link", { name: /View failed/ }).click();
    await expect(page).toHaveURL(/status=Failed/);
    await expect(page).toHaveURL(/period=2026-10/);
    await expect(page.getByRole("button", { name: /^Failed/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("global search, transaction inspector modal, focus trap, light dismiss, and clipboard actions work", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page
      .getByRole("searchbox", { name: "Search transactions", exact: true })
      .fill("Kestrel");
    await page
      .getByRole("searchbox", { name: "Search transactions", exact: true })
      .press("Enter");
    await expect(page).toHaveURL(/q=Kestrel/);
    await waitForLedger(page);
    await expect(ledgerRows(page).first()).toContainText("Kestrel");

    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const copy = ledgerRows(page)
      .first()
      .getByRole("button", { name: /^Copy transaction ID / });
    const id = (await copy.getAttribute("aria-label"))!.replace(
      "Copy transaction ID ",
      "",
    );
    await copy.click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(id);

    // Ledger inspector opens via native showModal, blocks `/` shortcut, and restores focus.
    const ledgerTrigger = ledgerRows(page)
      .first()
      .locator("button.ledger-customer-btn");
    await expect(ledgerTrigger).toHaveAttribute(
      "aria-label",
      /^Open transaction inspector for .+ — PAY-/,
    );
    await ledgerTrigger.click();
    const ledgerDialog = page.getByRole("dialog");
    await expect(ledgerDialog).toBeVisible();
    await expect(page.locator(".inspector-backdrop")).toHaveCount(0);
    expect(
      await page.evaluate(
        () =>
          document.querySelector("dialog[open]")?.matches(":modal") ?? false,
      ),
    ).toBe(true);
    await page.keyboard.press("/");
    await expect(
      page.getByLabel("Search by transaction ID, customer or email"),
    ).not.toBeFocused();
    await page.keyboard.press("Escape");
    await expect(ledgerDialog).toBeHidden();
    await expect(ledgerTrigger).toBeFocused();
    await page.keyboard.press("/");
    await expect(
      page.getByLabel("Search by transaction ID, customer or email"),
    ).toBeFocused();

    // Overview Recent transactions inspector: visible signals, focus trap, `/` guard, light dismiss.
    await page.goto("/");
    const recentTrigger = page.locator(".recent-list button").first();
    const accentBar = recentTrigger.locator("span[aria-hidden='true']").first();
    await expect(recentTrigger).toHaveAttribute("aria-expanded", "false");
    await expect(accentBar).toHaveCSS("opacity", "0");

    await recentTrigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Settlement note");
    await expect(page.locator(".inspector-backdrop")).toHaveCount(0);
    expect(
      await page.evaluate(
        () =>
          document.querySelector("dialog[open]")?.matches(":modal") ?? false,
      ),
    ).toBe(true);

    await expect(recentTrigger).toHaveAttribute("aria-expanded", "true");
    await expect(accentBar).toHaveCSS("opacity", "1");

    const closeBtn = dialog.getByRole("button", {
      name: "Close transaction inspector",
    });
    await expect(closeBtn).toBeFocused();

    // `/` does not steal focus to Topbar global search while dialog is open.
    const globalSearch = page.getByRole("searchbox", {
      name: "Search transactions",
      exact: true,
    });
    await page.keyboard.press("/");
    await expect(globalSearch).not.toBeFocused();
    await expect(closeBtn).toBeFocused();

    // Shift+Tab from first focusable wraps to last focusable link; Tab wraps back to close button.
    const lastFocusable = dialog.locator("a, button").last();
    await page.keyboard.press("Shift+Tab");
    await expect(lastFocusable).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(closeBtn).toBeFocused();

    // Clicking internal gaps or dialog border does not dismiss; dragging out does not dismiss.
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    await dialog.locator(".inspector-body").click({
      position: { x: 12, y: 12 },
    });
    await expect(dialog).toBeVisible();
    await page.mouse.click(
      dialogBox!.x + 2,
      dialogBox!.y + dialogBox!.height / 2,
    );
    await expect(dialog).toBeVisible();
    await page.mouse.move(
      dialogBox!.x + 24,
      dialogBox!.y + dialogBox!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      Math.max(8, dialogBox!.x - 40),
      dialogBox!.y + dialogBox!.height / 2,
    );
    await page.mouse.up();
    await expect(dialog).toBeVisible();

    // Clicking outside the <dialog> on ::backdrop closes it and restores focus to trigger.
    await page.mouse.click(
      Math.max(8, dialogBox!.x - 40),
      dialogBox!.y + dialogBox!.height / 2,
    );
    await expect(dialog).toBeHidden();
    await expect(recentTrigger).toBeFocused();
    await expect(recentTrigger).toHaveAttribute("aria-expanded", "false");
    await expect(accentBar).toHaveCSS("opacity", "0");

    // Escape also closes and restores focus, and `/` works again once closed.
    await recentTrigger.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(recentTrigger).toBeFocused();

    await page.keyboard.press("/");
    await expect(globalSearch).toBeFocused();
  });

  test("security headers, keyboard skip, theme persistence, and not-found navigation", async ({
    page,
  }) => {
    const response = await page.goto("/");
    const headers = response!.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("object-src 'none'");
    expect(headers["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["x-powered-by"]).toBeUndefined();

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    const toggle = page.getByRole("button", { name: "Switch to dark mode" });
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    const missing = await page.goto("/no-such-workspace");
    expect(missing!.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This view isn’t in the workspace",
    );
    await expect(
      page.getByRole("link", { name: "Back to overview" }),
    ).toBeVisible();
  });

  test("search, clear, focus preservation, and browser history restore canonical queries", async ({
    page,
  }) => {
    await goLedger(page);
    const search = page.getByRole("search", { name: "Filter ledger" });
    await search
      .getByLabel("Search by transaction ID, customer or email")
      .fill("Kestrel");
    await search.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/q=Kestrel/);
    await expect(ledgerRows(page).first()).toContainText("Kestrel");

    const clearChip = page.getByRole("button", { name: /Search: “Kestrel”/ });
    await clearChip.click();
    await expect(page).not.toHaveURL(/q=/);
    await page.goBack();
    await expect(page).toHaveURL(/q=Kestrel/);
    await page.goForward();
    await expect(page).not.toHaveURL(/q=/);

    // Focus preservation across filter changes (no key={canonical} unmount).
    const paidTab = page
      .getByRole("group", { name: "Payment status" })
      .getByRole("button", { name: /^Paid/ });
    await paidTab.focus();
    await paidTab.click();
    await expect(page).toHaveURL(/status=Success/);
    await expect(paidTab).toBeFocused();
  });

  test("period, plan, page size, pagination, and accessible desktop sorting", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await goLedger(page);

    await page.getByLabel("Billing period").selectOption("2026-10");
    await expect(page).toHaveURL(/period=2026-10/);

    await page.getByLabel("Plan").selectOption("Scale");
    await expect(page).toHaveURL(/plan=Scale/);

    await page.getByLabel("Plan").selectOption("");
    await page.getByLabel("Billing period").selectOption("");
    await page.getByLabel("Rows per page").selectOption("25");
    await expect(page).toHaveURL(/pageSize=25/);
    await expect(ledgerRows(page)).toHaveCount(25);

    const amountHeader = page
      .locator(".ledger-table th")
      .filter({ has: page.getByRole("button", { name: /^Amount/ }) });
    await amountHeader.getByRole("button", { name: /^Amount/ }).click();
    await expect(amountHeader).toHaveAttribute(
      "aria-sort",
      /ascending|descending/,
    );
    await expect(page).toHaveURL(/sortBy=amount/);
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
  });

  test("normalizes hostile filters and clamps oversized page", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));
    for (const query of [
      "?page=-1&sortBy=%3Cscript%3E&order=asc&period=bad",
      "?page=Infinity&sortBy=amount%3B%20DROP%20TABLE&order=wat&pageSize=99",
    ]) {
      await page.goto(`/transactions${query}`);
      await expect(page).toHaveURL(/\/transactions(?:\?|$)/);
      await expect(
        page.getByRole("heading", { level: 1, name: "Transactions" }),
      ).toBeVisible();
      await waitForLedger(page);
      await expect(page.locator(".ledger-table th[aria-sort]")).toHaveCount(2);
    }
    await page.goto("/transactions?page=99999");
    await expect(page).toHaveURL(/\/transactions(?:\?.*page=\d+)?$/);
    await waitForLedger(page);
    const lastPage = new URL(page.url()).searchParams.get("page");
    expect(Number(lastPage)).toBeGreaterThan(1);
    expect(Number(lastPage)).toBeLessThan(99999);
    await expect(
      page.getByRole("button", { name: "Next page" }),
    ).toBeDisabled();
    expect(consoleErrors).toEqual([]);
  });

  test("empty results identify filters, avoid duplicate reset, and hide CSV/pagination", async ({
    page,
  }) => {
    await goLedger(page, "?status=Success&q=NoSuchCustomer_7f3c");
    await expect(
      page.getByRole("heading", { name: "No matching transactions" }),
    ).toBeVisible();
    await expect(
      page.locator(".empty-state").getByText(/NoSuchCustomer_7f3c/),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Reset/i })).toHaveCount(1);
    await expect(page.getByRole("button", { name: /^Export/ })).toHaveCount(0);
    await expect(page.locator(".ledger-pagination")).toHaveCount(0);
    await expect(page.getByLabel("Rows per page")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next page" })).toHaveCount(
      0,
    );

    await page.getByRole("link", { name: "Reset all filters" }).click();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(ledgerRows(page)).toHaveCount(10);
  });

  test("clearing ledger search preserves other URL filters", async ({
    page,
  }) => {
    await goLedger(page, "?status=Success&period=2026-10");
    const search = page.getByRole("search", { name: "Filter ledger" });
    const searchInput = search.getByLabel(
      "Search by transaction ID, customer or email",
    );
    await searchInput.fill("Kestrel");
    await search.getByRole("button", { name: "Search" }).click();

    await expect(page).toHaveURL(/status=Success/);
    await expect(page).toHaveURL(/period=2026-10/);
    await expect(page).toHaveURL(/q=Kestrel/);

    await search.getByRole("button", { name: "Clear query" }).click();
    await expect(searchInput).toHaveValue("");
    await expect(searchInput).toBeFocused();
    await expect(page).not.toHaveURL(/q=/);
    await expect(page).toHaveURL(/status=Success/);
    await expect(page).toHaveURL(/period=2026-10/);
  });

  test("full-row amount click opens inspector and restores focus on desktop and mobile while copy button stays independent", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await goLedger(page);

      const firstRow = ledgerRows(page).first();
      const firstCopy = firstRow.getByRole("button", {
        name: /^Copy transaction ID /,
      });
      const copiedId = (await firstCopy.getAttribute("aria-label"))!.replace(
        "Copy transaction ID ",
        "",
      );
      await firstCopy.click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(firstCopy).toBeFocused();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(copiedId);

      const targetRow = ledgerRows(page).nth(1);
      const trigger = targetRow.locator("button.ledger-customer-btn");
      const rowId = await targetRow.locator(".mono-ref").innerText();
      await targetRow.locator(".ledger-td-amount").click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
        rowId,
      );
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(targetRow).toHaveAttribute("data-selected", "true");

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
    }
  });

  test("inspector supports previous/next navigation, boundaries, and clean reopening in recent and ledger", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const recentButtons = page.locator(".recent-list button");
    await expect(recentButtons).toHaveCount(5);
    const recentIds = await recentButtons.locator(".mono-ref").allInnerTexts();

    await recentButtons.first().click();
    const dialog = page.getByRole("dialog");
    const nav = dialog.getByRole("navigation", {
      name: "Transaction navigation",
    });
    const prevBtn = nav.getByRole("button", { name: "Previous transaction" });
    const nextBtn = nav.getByRole("button", { name: "Next transaction" });

    await expect(nav.getByText("1 of 5")).toBeVisible();
    await expect(prevBtn).toBeDisabled();
    await expect(prevBtn).toHaveAttribute("aria-disabled", "true");
    await expect(nextBtn).toBeEnabled();
    await prevBtn.focus();
    await expect(prevBtn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(nav.getByText("1 of 5")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      recentIds[0],
    );

    await nextBtn.click();
    await expect(nav.getByText("2 of 5")).toBeVisible();
    await expect(prevBtn).toBeEnabled();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      recentIds[1],
    );

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(recentButtons.first()).toBeFocused();

    // Reopening from the last item starts cleanly at 5 of 5 with Next disabled.
    await recentButtons.nth(4).click();
    await expect(nav.getByText("5 of 5")).toBeVisible();
    await expect(nextBtn).toBeDisabled();
    await expect(nextBtn).toHaveAttribute("aria-disabled", "true");
    await nextBtn.focus();
    await expect(nextBtn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(nav.getByText("5 of 5")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      recentIds[4],
    );
    await prevBtn.click();
    await expect(nav.getByText("4 of 5")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      recentIds[3],
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Reopening the first item resets to 1 of 5 rather than keeping prior position.
    await recentButtons.first().click();
    await expect(nav.getByText("1 of 5")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      recentIds[0],
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Ledger in-page navigation, boundaries, and reopening.
    await goLedger(page);
    const ledgerIds = await ledgerRows(page)
      .locator(".mono-ref")
      .allInnerTexts();
    expect(ledgerIds).toHaveLength(10);

    const firstTrigger = ledgerRows(page)
      .first()
      .locator("button.ledger-customer-btn");
    await ledgerRows(page).first().locator(".ledger-td-amount").click();
    await expect(nav.getByText("1 of 10")).toBeVisible();
    await expect(prevBtn).toBeDisabled();
    await expect(prevBtn).toHaveAttribute("aria-disabled", "true");
    await prevBtn.focus();
    await expect(prevBtn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(nav.getByText("1 of 10")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      ledgerIds[0],
    );

    await nextBtn.click();
    await expect(nav.getByText("2 of 10")).toBeVisible();
    await expect(prevBtn).toBeEnabled();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      ledgerIds[1],
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(firstTrigger).toBeFocused();

    // Reopening the same row starts back at 1 of 10.
    await firstTrigger.click();
    await expect(nav.getByText("1 of 10")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      ledgerIds[0],
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Opening the last row on the page enforces the upper boundary at 10 of 10.
    const lastTrigger = ledgerRows(page)
      .nth(9)
      .locator("button.ledger-customer-btn");
    await lastTrigger.click();
    await expect(nav.getByText("10 of 10")).toBeVisible();
    await expect(nextBtn).toBeDisabled();
    await expect(nextBtn).toHaveAttribute("aria-disabled", "true");
    await nextBtn.focus();
    await expect(nextBtn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(nav.getByText("10 of 10")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      ledgerIds[9],
    );
    await prevBtn.click();
    await expect(nav.getByText("9 of 10")).toBeVisible();
    await expect(dialog.locator(".inspector-header .mono-ref")).toHaveText(
      ledgerIds[8],
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(lastTrigger).toBeFocused();
  });

  test("CSV export downloads current page and full filtered records on desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await goLedger(page, "?status=Success");
    const fs = await import("node:fs/promises");

    await expect(page.getByRole("button", { name: "Export CSV" })).toHaveCount(
      0,
    );
    const exportPageBtn = page.getByRole("button", { name: /^Export page/ });
    const exportAllBtn = page.getByRole("button", { name: /^Export all/ });
    await expect(exportPageBtn).toBeVisible();
    await expect(exportAllBtn).toBeVisible();

    const downloadPage = page.waitForEvent("download");
    await exportPageBtn.click();
    const pageCsvFile = await downloadPage;
    expect(pageCsvFile.suggestedFilename()).toBe(
      "nattitor-transactions-page-1.csv",
    );
    const pageCsv = await fs.readFile((await pageCsvFile.path())!, "utf8");
    const pageLines = pageCsv
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/);
    expect(pageLines[0]).toBe(
      '"Transaction ID","Customer","Email","Plan","Method","Amount USD","Status","Notes","Created UTC"',
    );
    expect(pageLines.length).toBe(11);

    const downloadAll = page.waitForEvent("download");
    await exportAllBtn.click();
    const allCsvFile = await downloadAll;
    expect(allCsvFile.suggestedFilename()).toBe(
      "nattitor-transactions-filtered.csv",
    );
    const allCsv = await fs.readFile((await allCsvFile.path())!, "utf8");
    const allLines = allCsv
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/);
    expect(allLines[0]).toBe(pageLines[0]);
    expect(allLines.length).toBeGreaterThan(pageLines.length);
  });

  for (const width of [320, 390, 768, 1440]) {
    test(`responsive layout at ${width}px on overview and ledger`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/", "/transactions"]) {
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect
          .poll(() =>
            page.evaluate(
              () =>
                document.documentElement.scrollWidth <=
                document.documentElement.clientWidth,
            ),
          )
          .toBe(true);
        if (width < 768) {
          await expect(
            page.getByRole("navigation", { name: "Mobile navigation" }),
          ).toBeVisible();
        }
        if (route === "/transactions" && width >= 900) {
          await expect(
            page.getByRole("button", { name: /^Export page/ }),
          ).toBeVisible();
          await expect(
            page.getByRole("button", { name: /^Export all/ }),
          ).toBeVisible();
          await expect(
            page.getByRole("button", { name: "Export CSV" }),
          ).toHaveCount(0);
        }
        if (route === "/transactions" && width < 900) {
          await expect(page.getByLabel("Sort transactions")).toBeVisible();

          // Mobile status tabs render as a 2x2 grid below 768px.
          if (width < 768) {
            const tabBoxes = await page
              .locator(".status-tabs button.status-tab")
              .evaluateAll((buttons) =>
                buttons.map((button) => {
                  const r = button.getBoundingClientRect();
                  return { x: r.x, y: r.y, width: r.width, height: r.height };
                }),
              );
            expect(tabBoxes).toHaveLength(4);
            expect(Math.abs(tabBoxes[0].y - tabBoxes[1].y)).toBeLessThanOrEqual(
              2,
            );
            expect(tabBoxes[1].x).toBeGreaterThanOrEqual(
              tabBoxes[0].x + tabBoxes[0].width - 1,
            );
            expect(Math.abs(tabBoxes[2].y - tabBoxes[3].y)).toBeLessThanOrEqual(
              2,
            );
            expect(tabBoxes[3].x).toBeGreaterThanOrEqual(
              tabBoxes[2].x + tabBoxes[2].width - 1,
            );
            expect(tabBoxes[2].y).toBeGreaterThanOrEqual(
              tabBoxes[0].y + tabBoxes[0].height - 1,
            );
            expect(Math.abs(tabBoxes[0].x - tabBoxes[2].x)).toBeLessThanOrEqual(
              2,
            );
          }

          await expect(
            page.getByRole("button", { name: /^Export page/ }),
          ).toHaveCount(0);
          const exportTrigger = page.getByRole("button", {
            name: "Export CSV",
          });
          await expect(exportTrigger).toBeVisible();
          await expect(exportTrigger).toHaveAttribute("aria-expanded", "false");
          await exportTrigger.click();
          await expect(exportTrigger).toHaveAttribute("aria-expanded", "true");
          const menu = page.locator('#ledger-export-menu[role="menu"]');
          await expect(menu).toBeVisible();
          const menuBox = await menu.boundingBox();
          expect(menuBox).not.toBeNull();
          expect(menuBox!.x).toBeGreaterThanOrEqual(0);
          expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(width + 1);
          await expect(
            menu.getByRole("menuitem", { name: /^Export page/ }),
          ).toBeFocused();
          await page.keyboard.press("ArrowDown");
          await expect(
            menu.getByRole("menuitem", { name: /^Export all/ }),
          ).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(menu).toBeHidden();
          await expect(exportTrigger).toBeFocused();
        }
      }
    });
  }

  for (const width of [320, 390, 1440]) {
    test(`transaction inspector fits width, email wrap, and buttons without overflow at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/transactions?q=Harbor");
      await waitForLedger(page);

      const trigger = ledgerRows(page)
        .first()
        .locator("button.ledger-customer-btn");
      await trigger.click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      const metrics = await dialog.evaluate((el) => {
        const dialogRect = el.getBoundingClientRect();
        const body = el.querySelector(".inspector-body") as HTMLElement;
        const bodyRect = body.getBoundingClientRect();
        const dl = el.querySelector(".inspector-dl") as HTMLElement;
        const dlRect = dl.getBoundingClientRect();
        const emailLink = el.querySelector(
          'a[href^="mailto:"]',
        ) as HTMLAnchorElement;
        const emailRect = emailLink.getBoundingClientRect();
        const emailSpan = emailLink.querySelector("span") as HTMLSpanElement;
        const emailStyle = getComputedStyle(emailSpan);
        const closeBtn = el.querySelector(
          'button[aria-label="Close transaction inspector"]',
        ) as HTMLButtonElement;
        const closeRect = closeBtn.getBoundingClientRect();
        const copyButtons = Array.from(
          el.querySelectorAll<HTMLButtonElement>("button.copy-id-btn"),
        ).map((btn) => {
          const r = btn.getBoundingClientRect();
          return {
            width: r.width,
            height: r.height,
            left: r.left,
            right: r.right,
          };
        });
        const actionLinks = Array.from(
          el.querySelectorAll<HTMLAnchorElement>(
            ".inspector-body > div:last-child a",
          ),
        ).map((link) => {
          const r = link.getBoundingClientRect();
          return {
            left: r.left,
            right: r.right,
            scrollWidth: link.scrollWidth,
            clientWidth: link.clientWidth,
          };
        });

        return {
          docScrollWidth: document.documentElement.scrollWidth,
          docClientWidth: document.documentElement.clientWidth,
          dialogLeft: dialogRect.left,
          dialogRight: dialogRect.right,
          dialogWidth: dialogRect.width,
          dialogScrollWidth: el.scrollWidth,
          dialogClientWidth: el.clientWidth,
          bodyInnerWidth: bodyRect.width - 40,
          dlLeft: dlRect.left,
          dlRight: dlRect.right,
          dlWidth: dlRect.width,
          dlScrollWidth: dl.scrollWidth,
          dlClientWidth: dl.clientWidth,
          emailLeft: emailRect.left,
          emailRight: emailRect.right,
          emailTextOverflow: emailStyle.textOverflow,
          emailWhiteSpace: emailStyle.whiteSpace,
          emailSpanScrollWidth: emailSpan.scrollWidth,
          emailSpanClientWidth: emailSpan.clientWidth,
          closeWidth: closeRect.width,
          closeHeight: closeRect.height,
          closeRight: closeRect.right,
          copyButtons,
          actionLinks,
        };
      });

      expect(metrics.docScrollWidth).toBeLessThanOrEqual(
        metrics.docClientWidth,
      );
      expect(metrics.dialogLeft).toBeGreaterThanOrEqual(0);
      expect(metrics.dialogRight).toBeLessThanOrEqual(width + 1);
      expect(metrics.dialogScrollWidth).toBeLessThanOrEqual(
        metrics.dialogClientWidth + 1,
      );

      expect(metrics.dlLeft).toBeGreaterThanOrEqual(metrics.dialogLeft);
      expect(metrics.dlRight).toBeLessThanOrEqual(metrics.dialogRight + 1);
      expect(metrics.dlScrollWidth).toBeLessThanOrEqual(
        metrics.dlClientWidth + 1,
      );

      expect(metrics.emailLeft).toBeGreaterThanOrEqual(metrics.dlLeft);
      expect(metrics.emailRight).toBeLessThanOrEqual(metrics.dlRight + 1);
      expect(metrics.emailTextOverflow).not.toBe("ellipsis");
      expect(metrics.emailWhiteSpace).not.toBe("nowrap");
      expect(metrics.emailSpanScrollWidth).toBeLessThanOrEqual(
        metrics.emailSpanClientWidth + 1,
      );

      const minBtnSize = width < 900 ? 44 : 34;
      expect(metrics.closeWidth).toBeGreaterThanOrEqual(44);
      expect(metrics.closeHeight).toBeGreaterThanOrEqual(44);
      expect(metrics.closeRight).toBeLessThanOrEqual(metrics.dialogRight + 1);

      expect(metrics.copyButtons).toHaveLength(2);
      for (const btn of metrics.copyButtons) {
        expect(btn.width).toBeGreaterThanOrEqual(minBtnSize - 0.5);
        expect(btn.height).toBeGreaterThanOrEqual(minBtnSize - 0.5);
        expect(btn.left).toBeGreaterThanOrEqual(metrics.dlLeft);
        expect(btn.right).toBeLessThanOrEqual(metrics.dlRight + 1);
      }

      expect(metrics.actionLinks).toHaveLength(2);
      for (const link of metrics.actionLinks) {
        expect(link.left).toBeGreaterThanOrEqual(metrics.dialogLeft);
        expect(link.right).toBeLessThanOrEqual(metrics.dialogRight + 1);
        expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth + 1);
      }

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }

  test("axe WCAG 2 A/AA has no serious or critical violations in light and dark themes", async ({
    page,
  }) => {
    for (const theme of ["light", "dark"] as const) {
      await page.goto("/");
      if (theme === "dark") {
        await page.getByRole("button", { name: "Switch to dark mode" }).click();
      }
      for (const route of ["/", "/?customers=active", "/transactions"]) {
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa"])
          .analyze();
        const serious = results.violations.filter(
          (violation) =>
            violation.impact === "serious" || violation.impact === "critical",
        );
        expect(
          serious,
          `${theme} ${route}: ${JSON.stringify(serious.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(({ target }) => target) })))}`,
        ).toEqual([]);
      }
    }
  });
});
