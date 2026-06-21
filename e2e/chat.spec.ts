import { test, expect } from "@playwright/test";

// Authenticated as the seeded admin (storageState), who has teammates to message.
test.describe("chat (authenticated)", () => {
  test("sends a direct message that appears in the thread", async ({ page }) => {
    await page.goto("/chat");
    await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();

    // Open a conversation with the first teammate.
    const firstTeammate = page.locator("aside button").first();
    await expect(firstTeammate).toBeVisible();
    await firstTeammate.click();

    const body = `e2e ping ${Date.now()}`;
    await page.getByLabel("Message").fill(body);
    await page.getByRole("button", { name: "Send" }).click();

    // The sent message shows up in the thread (persisted + realtime-refreshed).
    await expect(page.getByText(body)).toBeVisible();
  });
});
