import { describe, it, expect, vi, beforeEach } from "vitest";
import type { JWT } from "next-auth/jwt";
import type { Session } from "next-auth";
import axios from "axios";

vi.mock("axios");
const mockedAxios = vi.mocked(axios, true);

// NextAuth() reaches into next/server at import time, which Vitest can't resolve outside
// Next's bundler. Stub the factory (hoisted by Vitest above the imports) so importing ./auth
// exercises the real config + callbacks (what we test) without booting the runtime.
vi.mock("next-auth", () => ({
  default: () => ({ handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() }),
}));

import { authOptions, refreshAccessToken } from "./auth";
import { authConfig } from "./auth.config";

// Fake access token; payload decodes like the route's (base64 JSON middle segment).
function makeAccessToken(claims: Record<string, unknown>): string {
  const payload = { exp: Math.floor(Date.now() / 1000) + 3600, ...claims };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64");
  return `header.${body}.signature`;
}

const jwtCallback = authOptions.callbacks!.jwt!;
const sessionCallback = authOptions.callbacks!.session!;

// Impersonated identity with an already-expired access token, so the next request rotates it.
function impersonatedToken(): JWT {
  return {
    accessToken: makeAccessToken({
      sub: "user-9",
      email: "victim@acme.io",
      role: "MEMBER",
      tenantId: "tenant-acme",
      isPlatformAdmin: false,
      act: { sub: "admin-1", email: "admin@base.io" },
    }),
    refreshToken: "base-refresh-token", // belongs to the base admin, not the victim
    accessTokenExpires: Date.now() - 1_000, // already expired
    id: "user-9",
    email: "victim@acme.io",
    name: "Victim User",
    role: "MEMBER",
    tenantId: "tenant-acme",
    isPlatformAdmin: false,
    impersonating: true,
    actorEmail: "admin@base.io",
  };
}

describe("refresh after impersonation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reverts the session identity to the base user the rotated token belongs to", async () => {
    // The base admin's refresh token mints a base-identity access token (no `act`).
    const baseAccessToken = makeAccessToken({
      sub: "admin-1",
      email: "admin@base.io",
      role: "ADMIN",
      tenantId: "tenant-base",
      isPlatformAdmin: true,
    });
    mockedAxios.post.mockResolvedValueOnce({
      data: { accessToken: baseAccessToken, refreshToken: "base-refresh-token-2" },
    });

    const token = (await jwtCallback({
      token: impersonatedToken(),
      user: undefined as never,
      account: null,
      trigger: undefined,
    })) as JWT;

    // Identity must track the rotated (base) bearer token, not the stale impersonation.
    expect(token.accessToken).toBe(baseAccessToken);
    expect(token.refreshToken).toBe("base-refresh-token-2");
    expect(token.id).toBe("admin-1");
    expect(token.email).toBe("admin@base.io");
    expect(token.role).toBe("ADMIN");
    expect(token.tenantId).toBe("tenant-base");
    expect(token.isPlatformAdmin).toBe(true);
    expect(token.impersonating).toBe(false);
    expect(token.actorEmail).toBeNull();
    expect(token.error).toBeUndefined();

    // The session the UI sees must match the effective bearer-token identity.
    const session = (await sessionCallback({
      session: { user: {} } as Session,
      token,
    } as never)) as Session;
    const [, body] = session.accessToken.split(".");
    const claims = JSON.parse(Buffer.from(body, "base64").toString());
    expect(session.user.email).toBe(claims.email);
    expect(session.user.id).toBe(claims.sub);
    expect(session.user.role).toBe(claims.role);
    expect(session.user.tenantId).toBe(claims.tenantId);
    expect(session.user.impersonating).toBe(false);
    expect(session.user.actorEmail).toBeNull();
  });

  it("keeps an impersonation token impersonating when refresh ever returns an act claim", async () => {
    // Defensive: if the rotated token still carries `act`, the session stays impersonated.
    const stillImpersonating = makeAccessToken({
      sub: "user-9",
      email: "victim@acme.io",
      role: "MEMBER",
      tenantId: "tenant-acme",
      isPlatformAdmin: false,
      act: { sub: "admin-1", email: "admin@base.io" },
    });
    mockedAxios.post.mockResolvedValueOnce({
      data: { accessToken: stillImpersonating, refreshToken: "r2" },
    });

    const token = await refreshAccessToken(impersonatedToken());

    expect(token.impersonating).toBe(true);
    expect(token.actorEmail).toBe("admin@base.io");
    expect(token.email).toBe("victim@acme.io");
  });

  it("flags an error without changing identity when refresh fails", async () => {
    mockedAxios.post.mockRejectedValueOnce(new Error("revoked"));

    const token = await refreshAccessToken(impersonatedToken());

    expect(token.error).toBe("RefreshAccessTokenError");
    expect(token.impersonating).toBe(true); // unchanged — caller must force re-login
  });
});

describe("jwt callback", () => {
  beforeEach(() => vi.clearAllMocks());

  it("seeds the token from the authorized user on initial sign-in", async () => {
    const accessToken = makeAccessToken({ sub: "u1" });
    const token = (await jwtCallback({
      token: {} as JWT,
      user: {
        id: "u1",
        email: "u1@base.io",
        name: "User One",
        role: "MANAGER",
        tenantId: "tenant-1",
        isPlatformAdmin: false,
        accessToken,
        refreshToken: "r1",
      } as never,
      account: null,
      trigger: undefined,
    })) as JWT;

    expect(token.accessToken).toBe(accessToken);
    expect(token.refreshToken).toBe("r1");
    expect(token.accessTokenExpires).toBeGreaterThan(Date.now());
    expect(token.id).toBe("u1");
    expect(token.role).toBe("MANAGER");
    expect(token.impersonating).toBe(false);
    expect(token.actorEmail).toBeNull();
    expect(mockedAxios.post).not.toHaveBeenCalled(); // no refresh on sign-in
  });

  it("swaps the whole identity on a session update (tenant switch / impersonate)", async () => {
    const switched = makeAccessToken({ sub: "u1", tenantId: "tenant-2" });
    const token = (await jwtCallback({
      token: { accessToken: "old", refreshToken: "r1", id: "u1", tenantId: "tenant-1" } as JWT,
      user: undefined as never,
      account: null,
      trigger: "update",
      session: {
        accessToken: switched,
        user: { id: "u1", tenantId: "tenant-2", role: "ADMIN", impersonating: false },
      },
    } as never)) as JWT;

    expect(token.accessToken).toBe(switched);
    expect(token.tenantId).toBe("tenant-2");
    expect(token.role).toBe("ADMIN");
    expect(token.refreshToken).toBe("r1"); // refresh token left untouched so expiry reverts to base
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it("carries the actor claim into the token on an impersonation update", async () => {
    const asVictim = makeAccessToken({
      sub: "victim",
      act: { sub: "admin-1", email: "admin@base.io" },
    });
    const token = (await jwtCallback({
      token: { accessToken: "old", refreshToken: "r1", id: "admin-1" } as JWT,
      user: undefined as never,
      account: null,
      trigger: "update",
      session: {
        accessToken: asVictim,
        user: {
          id: "victim",
          impersonating: true,
          actor: { sub: "admin-1", email: "admin@base.io" },
        },
      },
    } as never)) as JWT;

    expect(token.impersonating).toBe(true);
    expect(token.actorEmail).toBe("admin@base.io");
    expect(token.id).toBe("victim");
  });

  it("reuses a still-valid token without hitting the refresh endpoint", async () => {
    const valid: JWT = {
      accessToken: "live",
      refreshToken: "r1",
      accessTokenExpires: Date.now() + 10 * 60_000, // well within the 60s leeway
      id: "u1",
      email: "u1@base.io",
      name: null,
      role: "MEMBER",
      tenantId: "tenant-1",
      isPlatformAdmin: false,
      impersonating: false,
      actorEmail: null,
    };
    const token = (await jwtCallback({
      token: valid,
      user: undefined as never,
      account: null,
      trigger: undefined,
    })) as JWT;

    expect(token).toBe(valid);
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it("rotates an expired token via the refresh endpoint", async () => {
    const rotated = makeAccessToken({ sub: "u1", role: "MEMBER", tenantId: "tenant-1" });
    mockedAxios.post.mockResolvedValueOnce({ data: { accessToken: rotated, refreshToken: "r2" } });

    const token = (await jwtCallback({
      token: {
        accessToken: "stale",
        refreshToken: "r1",
        accessTokenExpires: Date.now() - 1_000, // expired
        id: "u1",
      } as JWT,
      user: undefined as never,
      account: null,
      trigger: undefined,
    })) as JWT;

    expect(mockedAxios.post).toHaveBeenCalledOnce();
    expect(token.accessToken).toBe(rotated);
    expect(token.refreshToken).toBe("r2");
  });
});

describe("session callback", () => {
  beforeEach(() => vi.clearAllMocks());

  it("propagates the RefreshAccessTokenError flag so the client can force re-login", async () => {
    const token = { ...impersonatedToken(), error: "RefreshAccessTokenError" } as JWT;
    const session = (await sessionCallback({
      session: { user: {} } as Session,
      token,
    } as never)) as Session;

    expect(session.error).toBe("RefreshAccessTokenError");
    expect(session.user.id).toBe(token.id);
  });

  it("leaves error undefined for a healthy token", async () => {
    const token = impersonatedToken();
    const session = (await sessionCallback({
      session: { user: {} } as Session,
      token,
    } as never)) as Session;

    expect(session.error).toBeUndefined();
  });
});

describe("authorized edge gate", () => {
  const authorized = authConfig.callbacks!.authorized!;

  it("admits a request carrying a session", () => {
    expect(authorized({ auth: { user: {} } } as never)).toBe(true);
  });

  it("rejects an unauthenticated request", () => {
    expect(authorized({ auth: null } as never)).toBe(false);
  });
});
