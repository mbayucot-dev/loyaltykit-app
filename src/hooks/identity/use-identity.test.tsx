import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { IdentityResponse } from "@/types";
import { makeQueryClient, wrapperWith } from "@/test/query";

const post = vi.fn();
vi.mock("@/lib/api", () => ({ api: { post: (...a: unknown[]) => post(...a) } }));

const update = vi.fn().mockResolvedValue(undefined);
vi.mock("next-auth/react", () => ({ useSession: () => ({ update }) }));

import { useSwitchTenant, useImpersonate, useStopImpersonation } from "./use-identity";

const identity: IdentityResponse = {
  accessToken: "new-token",
  user: { id: "u2", email: "u2@b.io", name: "Two", role: "MEMBER", tenantId: "t2" },
};

beforeEach(() => vi.clearAllMocks());

describe("useSwitchTenant", () => {
  it("posts the tenant, pushes the new identity into the session, and drops all cache", async () => {
    post.mockResolvedValueOnce({ data: identity });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSwitchTenant(), { wrapper: wrapperWith(client) });

    await act(async () => {
      await result.current.mutateAsync("t2");
    });

    expect(post).toHaveBeenCalledWith("/auth/switch-tenant", { tenantId: "t2" });
    expect(update).toHaveBeenCalledWith({ accessToken: "new-token", user: identity.user });
    expect(spy).toHaveBeenCalledWith(); // invalidateQueries() with no key = everything
  });
});

describe("useImpersonate", () => {
  it("posts the target user id and swaps identity", async () => {
    post.mockResolvedValueOnce({ data: identity });
    const { result } = renderHook(() => useImpersonate(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await act(async () => {
      await result.current.mutateAsync("u2");
    });
    expect(post).toHaveBeenCalledWith("/auth/impersonate", { userId: "u2" });
    expect(update).toHaveBeenCalledWith({ accessToken: "new-token", user: identity.user });
  });
});

describe("useStopImpersonation", () => {
  it("posts with no body and reverts identity", async () => {
    post.mockResolvedValueOnce({ data: identity });
    const { result } = renderHook(() => useStopImpersonation(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await act(async () => {
      await result.current.mutateAsync(undefined);
    });
    expect(post).toHaveBeenCalledWith("/auth/stop-impersonation");
    expect(update).toHaveBeenCalledOnce();
  });

  it("does not touch the session when the request fails", async () => {
    post.mockRejectedValueOnce(new Error("nope"));
    const { result } = renderHook(() => useStopImpersonation(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await act(async () => {
      await result.current.mutateAsync(undefined).catch(() => {});
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(update).not.toHaveBeenCalled();
  });
});
