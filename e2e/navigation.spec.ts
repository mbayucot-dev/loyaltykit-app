import { test, expect, Page } from "@playwright/test";

// Authenticated project (stored session). Walks the sidebar and asserts each page renders.
const PAGES = ["Members", "Rewards", "Campaigns", "Transactions", "Settings"] as const;

// Scope to the sidebar — the breadcrumb also exposes the current page as a `link`.
const sidebarLink = (page: Page, name: string) =>
  page.locator('[data-sidebar="sidebar"]').getByRole("link", { name, exact: true });

test.describe("navigation (authenticated)", () => {
  test("visits every section from the sidebar", async ({ page }) => {
    await page.goto("/members");
    for (const name of PAGES) {
      await sidebarLink(page, name).click();
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("members page lists seeded members", async ({ page }) => {
    await page.goto("/members");
    await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
    // Seed creates alice@example.com for the acme tenant.
    await expect(page.getByText("alice@example.com")).toBeVisible();
  });

  test("campaigns page shows seeded campaigns", async ({ page }) => {
    await page.goto("/campaigns");
    await expect(page.getByText("June Birthday Treat")).toBeVisible();
    await expect(page.getByText("Young Members Welcome")).toBeVisible();
  });
});
