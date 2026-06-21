import { test, expect, APIRequestContext } from "@playwright/test";
import { authedApi } from "./helpers";

// Fully isolated: creates its own reward, member, and campaign with unique names so the
// assertion proves causation (this run → these rows), not coincidence with existing data.
test.describe("campaign issuance (authenticated)", () => {
  let api: APIRequestContext;

  test.beforeAll(async () => {
    api = await authedApi();
  });
  test.afterAll(async () => {
    await api.dispose();
  });

  test("running a campaign issues the expected reward into the ledger", async ({ page }) => {
    // Unique per run so rows can't collide with seed/other-run data.
    const tag = `e2e-${Date.now()}`;
    const year = new Date().getFullYear();
    const validFrom = new Date(Date.UTC(year, 0, 1)).toISOString();
    const validTo = new Date(Date.UTC(year + 1, 0, 1)).toISOString();

    const rewardRes = await api.post("rewards", {
      data: { name: `Reward ${tag}`, type: "POINTS", pointsValue: 25, validFrom, validTo },
    });
    expect(rewardRes.ok(), `create reward: ${rewardRes.status()}`).toBeTruthy();
    const reward = await rewardRes.json();

    // Born in July — no seeded member has a July birthday, so the campaign audience is just this member.
    const memberEmail = `member-${tag}@example.com`;
    const memberRes = await api.post("members", {
      data: { email: memberEmail, firstName: "E2E", lastName: "Member", birthDate: `${year - 30}-07-15` },
    });
    expect(memberRes.ok(), `create member: ${memberRes.status()}`).toBeTruthy();

    const campaignName = `Campaign ${tag}`;
    const campaignRes = await api.post("campaigns", {
      data: {
        name: campaignName,
        frequency: "ONCE",
        birthMonth: 7,
        startsAt: validFrom,
        endsAt: validTo,
        rewardIds: [reward.id],
      },
    });
    expect(campaignRes.ok(), `create campaign: ${campaignRes.status()}`).toBeTruthy();
    const campaign = await campaignRes.json();

    // Activate it (optimistic-locking version from the create response).
    const activateRes = await api.patch(`campaigns/${campaign.id}/status`, {
      data: { status: "ACTIVE", version: campaign.version ?? 0 },
    });
    expect(activateRes.ok(), `activate: ${activateRes.status()}`).toBeTruthy();

    // Run it from the UI — the action under test. Search narrows the grid to our unique campaign.
    await page.goto("/campaigns");
    await page.getByLabel("Search").fill(campaignName);
    const row = page.locator("table tbody tr", { hasText: campaignName });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Run now" }).click();
    await expect(page.getByText(/Issuance started/i)).toBeVisible();

    // Reward lands in the ledger tied to this member + campaign (issued by the async worker).
    await expect(async () => {
      await page.goto("/transactions");
      const row = page.locator("table tbody tr", { hasText: memberEmail });
      await expect(row).toBeVisible();
      await expect(row).toContainText(campaignName);
      await expect(row).toContainText("25 pts");
    }).toPass({ timeout: 20_000, intervals: [1000, 2000, 3000] });
  });
});
