import { describe, it, expect, vi, beforeEach } from "vitest";

// next-auth/react is mocked before each fresh import of ./api so the interceptors close over
// the mocks. The module-level `signingOut` guard means we re-import the module per test to get
// a clean guard state.
const getSession = vi.fn();
const signOut = vi.fn();
vi.mock("next-auth/react", () => ({
  getSession: () => getSession(),
  signOut: (...a: unknown[]) => signOut(...a),
}));

async function freshApi() {
  vi.resetModules();
  // Cast to any: the tests reach into axios's internal `interceptors.*.handlers` array.
  return (await import("./api")).api as any;
}

// Drive a request through the real request-interceptor chain without a network call.
async function runRequest(api: any, config: Record<string, unknown> = {}) {
  const handlers = api.interceptors.request.handlers.filter(Boolean);
  let cfg: any = { headers: {}, ...config };
  for (const h of handlers) cfg = await h.fulfilled(cfg);
  return cfg;
}

// Drive an error through the real response-interceptor chain.
async function runResponseError(api: any, error: unknown) {
  const handlers = api.interceptors.response.handlers.filter(Boolean);
  let err = error;
  for (const h of handlers) {
    if (h.rejected) {
      try {
        await h.rejected(err);
      } catch (e) {
        err = e;
      }
    }
  }
  return err;
}

describe("instance config", () => {
  it("sets a request timeout so a hung API can't pin the client", async () => {
    const api = await freshApi();
    expect(api.defaults.timeout).toBe(15_000);
  });
});

describe("request interceptor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("attaches the bearer token from the session", async () => {
    const api = await freshApi();
    getSession.mockResolvedValueOnce({ accessToken: "tok-123" });
    const cfg = await runRequest(api);
    expect(cfg.headers.Authorization).toBe("Bearer tok-123");
  });

  it("leaves the header unset when there is no session", async () => {
    const api = await freshApi();
    getSession.mockResolvedValueOnce(null);
    const cfg = await runRequest(api);
    expect(cfg.headers.Authorization).toBeUndefined();
  });
});

describe("response interceptor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes successful responses straight through", async () => {
    const api = await freshApi();
    const handlers = api.interceptors.response.handlers.filter(Boolean);
    const res = { status: 200, data: "ok" };
    expect(handlers[0].fulfilled(res)).toBe(res);
  });

  it("signs the user out and redirects to /login on a 401", async () => {
    const api = await freshApi();
    await runResponseError(api, { response: { status: 401 } });
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/login" });
  });

  it("does not sign out on non-401 errors", async () => {
    const api = await freshApi();
    await runResponseError(api, { response: { status: 500 } });
    expect(signOut).not.toHaveBeenCalled();
  });

  it("only signs out once across repeated 401s (no re-entry loop)", async () => {
    const api = await freshApi();
    await runResponseError(api, { response: { status: 401 } });
    await runResponseError(api, { response: { status: 401 } });
    expect(signOut).toHaveBeenCalledOnce();
  });

  it("rejects with the original error so callers still see the failure", async () => {
    const api = await freshApi();
    const err = { response: { status: 403 }, message: "forbidden" };
    const out = await runResponseError(api, err);
    expect(out).toBe(err);
  });
});
