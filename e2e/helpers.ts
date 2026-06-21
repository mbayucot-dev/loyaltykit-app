import { Page, expect, request, APIRequestContext } from "@playwright/test";
import { encode } from "next-auth/jwt";

/** Seeded ADMIN for the "acme" tenant (api/prisma/seed.ts). All seed passwords are password123. */
export const ADMIN = { email: "admin@acme.com", password: "password123" };

// Trailing slash so relative paths ("auth/login") resolve under /api/v1, not replace it.
const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4001/api/v1").replace(/\/?$/, "/");

// ─── UI login (the behavioural path, exercised by auth.spec.ts) ──────────────────────────

/** Fill and submit the login form. Labels aren't tied to inputs, so target placeholders + the button role. */
export async function login(page: Page, creds = ADMIN) {
  await page.goto("/login");
  await page.getByPlaceholder("you@example.com").fill(creds.email);
  await page.getByPlaceholder("••••••••").fill(creds.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** Log in through the UI and land on /members. */
export async function loginAndLand(page: Page, creds = ADMIN) {
  await login(page, creds);
  await expect(page.getByText("Signed in")).toBeVisible();
  await page.waitForURL(/\/members/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
}

// ─── Programmatic auth (fast, no UI — used to seed storageState and for data setup) ──────

type LoginResult = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name?: string | null;
    role: string;
    tenantId: string;
    isPlatformAdmin?: boolean;
  };
};

/** Authenticate against the API directly (no browser). */
export async function apiLogin(creds = ADMIN): Promise<LoginResult> {
  const ctx = await request.newContext({ baseURL: API_BASE });
  const res = await ctx.post("auth/login", { data: creds });
  if (!res.ok()) throw new Error(`API login failed: ${res.status()} ${await res.text()}`);
  const body = (await res.json()) as LoginResult;
  await ctx.dispose();
  return body;
}

function accessTokenExpiry(jwt: string): number {
  try {
    const [, payload] = jwt.split(".");
    const { exp } = JSON.parse(Buffer.from(payload, "base64").toString());
    return typeof exp === "number" ? exp * 1000 : Date.now() + 15 * 60_000;
  } catch {
    return Date.now() + 15 * 60_000;
  }
}

// Auth.js v5 derives the JWE encryption key from secret + salt, where the salt is the
// session cookie's name. Over http (dev) that's the unprefixed `authjs.session-token`.
const SESSION_COOKIE = "authjs.session-token";

/** Mint an Auth.js-compatible storageState without the UI: API login, then encrypt a session
 *  JWT with the same claims + secret the app's `jwt` callback would set. */
export async function buildAuthState(creds = ADMIN) {
  const { accessToken, refreshToken, user } = await apiLogin(creds);
  // v5 prefers AUTH_SECRET but still reads NEXTAUTH_SECRET for back-compat.
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET must be set to mint a session token");

  const token = await encode({
    secret,
    salt: SESSION_COOKIE,
    token: {
      accessToken,
      refreshToken,
      accessTokenExpires: accessTokenExpiry(accessToken),
      id: user.id,
      email: user.email,
      name: user.name ?? null,
      role: user.role,
      tenantId: user.tenantId,
      isPlatformAdmin: user.isPlatformAdmin ?? false,
      impersonating: false,
      actorEmail: null,
    },
  });

  return {
    cookies: [
      {
        name: SESSION_COOKIE, // http/dev cookie name (no __Secure- prefix)
        value: token,
        domain: "localhost",
        path: "/",
        expires: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
        httpOnly: true,
        secure: false,
        sameSite: "Lax" as const,
      },
    ],
    origins: [],
  };
}

/** Authenticated API context for test data setup/teardown (bearer token carries the tenant). */
export async function authedApi(creds = ADMIN): Promise<APIRequestContext> {
  const { accessToken } = await apiLogin(creds);
  return request.newContext({
    baseURL: API_BASE,
    extraHTTPHeaders: { Authorization: `Bearer ${accessToken}` },
  });
}
