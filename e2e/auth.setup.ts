import { test as setup, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "fs";
import { dirname } from "path";
import { buildAuthState } from "./helpers";

const authFile = "e2e/.auth/user.json";
const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:4000";

// Mint the session programmatically (API login + encoded NextAuth JWT), then verify the
// minted cookie actually authenticates in a real browser.
setup("authenticate", async ({ browser }) => {
  const state = await buildAuthState();
  mkdirSync(dirname(authFile), { recursive: true });
  writeFileSync(authFile, JSON.stringify(state, null, 2));

  const ctx = await browser.newContext({ storageState: authFile, baseURL: BASE_URL });
  const page = await ctx.newPage();
  await page.goto("/members");
  await expect(page).toHaveURL(/\/members/); // not bounced to /login → session is valid
  await ctx.close();
});
