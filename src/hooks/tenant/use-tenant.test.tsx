import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
const patch = vi.fn();
vi.mock("@/lib/api", () => ({
  api: { get: (...a: unknown[]) => get(...a), patch: (...a: unknown[]) => patch(...a) },
}));

import { tenantQueries, useTenant, useUpdateTenant } from "./use-tenant";

beforeEach(() => vi.clearAllMocks());

describe("useTenant", () => {
  it("keys on tenant/me and fetches the current tenant", async () => {
    expect(tenantQueries.me().queryKey).toEqual(["tenant", "me"]);
    get.mockResolvedValueOnce({ data: { id: "t1", name: "Acme" } });
    const { result } = renderHook(() => useTenant(), { wrapper: wrapperWith(makeQueryClient()) });
    await waitFor(() => expect(result.current.data?.name).toBe("Acme"));
    expect(get).toHaveBeenCalledWith("/tenants/me");
  });
});

describe("useUpdateTenant", () => {
  it("patches /tenants/me and invalidates the tenant namespace", async () => {
    patch.mockResolvedValueOnce({ data: { id: "t1", name: "New" } });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateTenant(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync({ name: "New" });
    });
    expect(patch).toHaveBeenCalledWith("/tenants/me", { name: "New" });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["tenant"] });
  });
});
