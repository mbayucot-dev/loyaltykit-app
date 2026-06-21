import { defineConfig, devices } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

// Load .env exactly like Next does, so the test process (programmatic login / API setup)
// sees NEXTAUTH_SECRET, NEXT_PUBLIC_API_URL, etc.
loadEnvConfig(process.cwd());

/**
 * E2E config. Tests run against the PRODUCTION build (`next build && next start`), not the
 * dev server — that's what ships, it has no lazy route compilation (so no cold-start auth
 * race), and it's faster per test. Requires the API (port 4001) + Postgres/Redis running
 * and seeded; the app's NextAuth credentials provider proxies to the live API.
 *
 *   docker compose up -d postgres redis
 *   (cd ../api && npm run start:dev)        # API + BullMQ worker in-process
 *   npm run test:e2e                        # builds + serves the app, runs the suite
 */
const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:4000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
  },
  projects: [
    // 1. Mint an authenticated session (programmatically, via the API) → storageState.
    { name: "setup", testMatch: /auth\.setup\.ts/ },

    // 2. Logged-out flows (login itself, protected-route redirect) — no stored session.
    {
      name: "logged-out",
      testMatch: /auth\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },

    // 3. Authenticated flows — reuse the minted session, no per-test login.
    {
      name: "authenticated",
      testIgnore: /auth\.(spec|setup)\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/user.json" },
    },
  ],
  webServer: {
    // CI builds the app in its own step (fast-fail on build errors); locally the single
    // `test:e2e` command builds + serves for convenience.
    command: process.env.CI ? "npm run start" : "npm run build && npm run start",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
