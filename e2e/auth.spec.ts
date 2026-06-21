import { test, expect } from "@playwright/test";
import { ADMIN, login, loginAndLand } from "./helpers";

// Logged-out flows. This project has no stored session, so we start unauthenticated.
test.describe("authentication", () => {
  test("signs in with valid credentials and lands on /members", async ({ page }) => {
    await loginAndLand(page);
    await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
  });

  test("rejects invalid credentials and stays on /login", async ({ page }) => {
    await login(page, { email: ADMIN.email, password: "wrongpassword" });
    await expect(page.getByText("Invalid email or password")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("client-side validation blocks a too-short password", async ({ page }) => {
    // Valid email + short password surfaces the Zod resolver error, not a native browser bubble.
    await page.goto("/login");
    await page.getByPlaceholder("you@example.com").fill("admin@acme.com");
    await page.getByPlaceholder("••••••••").fill("123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Password must be at least 6 characters")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects unauthenticated access to a protected route", async ({ page }) => {
    await page.goto("/members");
    await expect(page).toHaveURL(/\/login/);
  });
});
