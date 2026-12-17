import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const queueRows = (page: Page) =>
  page.locator('section[aria-label="Collections queue"] tbody tr');

async function waitForCollections(page: Page) {
  await expect(
    page.getByRole("heading", { level: 1, name: "Collections" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Collection exposure summary" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Collections queue" }),
  ).toBeVisible();
}

test.describe("collections operational view", () => {
  test("topbar navigation marks Collections active on desktop and mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const desktopNav = page.getByRole("navigation", {
      name: "Primary navigation",
    });
    await desktopNav.getByRole("link", { name: "Collections" }).click();
    await expect(page).toHaveURL(/\/collections$/);
    await waitForCollections(page);

    await expect(
      desktopNav.getByRole("link", { name: "Collections" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      desktopNav.getByRole("link", { name: "Overview" }),
    ).not.toHaveAttribute("aria-current", "page");
    await expect(
      desktopNav.getByRole("link", { name: "Transactions" }),
    ).not.toHaveAttribute("aria-current", "page");

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileNav = page.getByRole("navigation", {
      name: "Mobile navigation",
    });
    await expect(
      mobileNav.getByRole("link", { name: "Collections" }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("default current-month view reconciles Overview October 2026 totals without pagination or Paid rows", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    const watchText = await page.locator("#collection-watch").innerText();
    expect(watchText).toContain("10 pending");
    expect(watchText).toContain("4 failed");
    expect(watchText).toContain("$2,886");

    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Collections" })
      .click();
    await expect(page).toHaveURL(/\/collections$/);
    await waitForCollections(page);

    const summary = page.getByRole("region", {
      name: "Collection exposure summary",
    });
    await expect(summary).toContainText("$2,886.00");
    await expect(summary).toContainText("14 unpaid (10 pending + 4 failed)");
    await expect(summary).toContainText("$2,140.00");
    await expect(summary).toContainText("10 payments");
    await expect(summary).toContainText("$746.00");
    await expect(summary).toContainText("4 payments");

    await expect(queueRows(page)).toHaveCount(14);
    await expect(
      page.getByRole("status", { name: "Queue summary" }),
    ).toContainText("14 unpaid · October 2026");

    await expect(
      page.locator('section[aria-label="Collections queue"] .status-success'),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("switches between current month, all periods, and closed periods with empty-state recovery", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/collections");
    await waitForCollections(page);

    await page
      .getByRole("group", { name: "Temporal scope" })
      .getByRole("link", { name: "All periods" })
      .click();
    await expect(page).toHaveURL(/\/collections\?period=all$/);

    const summary = page.getByRole("region", {
      name: "Collection exposure summary",
    });
    await expect(summary).toContainText("$19,614.00");
    await expect(summary).toContainText("86 unpaid (66 pending + 20 failed)");
    await expect(queueRows(page)).toHaveCount(86);
    await expect(
      page.locator('section[aria-label="Collections queue"] .status-success'),
    ).toHaveCount(0);

    await page.getByLabel("Billing period").selectOption("2026-09");
    await expect(page).toHaveURL(/\/collections\?period=2026-09$/);
    await expect(queueRows(page)).toHaveCount(12);
    await expect(
      page.getByRole("status", { name: "Queue summary" }),
    ).toContainText("12 unpaid · September 2026");

    await page.getByLabel("Billing period").selectOption("2025-11");
    await expect(page).toHaveURL(/\/collections\?period=2025-11$/);
    await expect(queueRows(page)).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: "No unpaid receivables in November 2025",
      }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Return to October 2026" }).click();
    await expect(page).toHaveURL(/\/collections$/);
    await expect(queueRows(page)).toHaveCount(14);
  });

  test("filters Pending and Failed states and normalizes hostile status=Success", async ({
    page,
  }) => {
    await page.goto("/collections");
    await waitForCollections(page);

    const statusGroup = page.getByRole("group", { name: "Collection status" });
    await statusGroup.getByRole("link", { name: /^Pending/ }).click();
    await expect(page).toHaveURL(/\/collections\?status=Pending$/);
    await expect(queueRows(page)).toHaveCount(10);
    await expect(
      page.locator('section[aria-label="Collections queue"] .status-failed'),
    ).toHaveCount(0);

    await statusGroup.getByRole("link", { name: /^Failed/ }).click();
    await expect(page).toHaveURL(/\/collections\?status=Failed$/);
    await expect(queueRows(page)).toHaveCount(4);
    await expect(
      page.locator('section[aria-label="Collections queue"] .status-pending'),
    ).toHaveCount(0);

    await statusGroup.getByRole("link", { name: /^All/ }).click();
    await expect(page).toHaveURL(/\/collections$/);
    await expect(queueRows(page)).toHaveCount(14);

    await page.goto("/collections?status=Success&period=2026-10");
    await expect(queueRows(page)).toHaveCount(14);
    await expect(
      page.locator('section[aria-label="Collections queue"] .status-success'),
    ).toHaveCount(0);
  });

  test("reference links open the exact transaction in Transactions", async ({
    page,
  }) => {
    await page.goto("/collections");
    await waitForCollections(page);

    const firstRow = queueRows(page).first();
    const refLink = firstRow.locator('a[href^="/transactions?q="]');
    const refId = (await refLink.innerText()).trim();
    expect(refId).toMatch(/^PAY-\d{4}-\d{4}$/);

    await refLink.click();
    await expect(page).toHaveURL(
      new RegExp(`/transactions\\?q=${encodeURIComponent(refId)}$`),
    );
    await expect(
      page.getByRole("region", { name: "Transaction ledger" }),
    ).toBeVisible();
    const ledgerRows = page.locator(".ledger-table tbody tr");
    await expect(ledgerRows).toHaveCount(1);
    await expect(ledgerRows.first()).toContainText(refId);
  });

  test("mobile 390x844 shows first queue row above the fold without duplicate period tabs or overflow at 320px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/collections");
    await waitForCollections(page);

    await expect(
      page.getByRole("group", { name: "Temporal scope" }),
    ).toBeHidden();
    await expect(page.getByLabel("Billing period")).toBeVisible();

    const firstRowBox = await queueRows(page).first().boundingBox();
    expect(firstRowBox).not.toBeNull();
    expect(firstRowBox!.y).toBeLessThan(844);
    expect(firstRowBox!.y + firstRowBox!.height).toBeLessThanOrEqual(844);

    await page.setViewportSize({ width: 320, height: 800 });
    for (const route of ["/collections", "/collections?period=all"]) {
      await page.goto(route);
      await waitForCollections(page);
      await expect(
        page.getByRole("navigation", { name: "Mobile navigation" }),
      ).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
        )
        .toBe(true);
    }
  });

  test("axe WCAG 2 A/AA has no serious or critical violations in light and dark themes", async ({
    page,
  }) => {
    for (const theme of ["light", "dark"] as const) {
      await page.goto("/collections");
      if (theme === "dark") {
        await page.getByRole("button", { name: "Switch to dark mode" }).click();
      }
      for (const route of ["/collections", "/collections?period=all"]) {
        await page.goto(route);
        await waitForCollections(page);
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
