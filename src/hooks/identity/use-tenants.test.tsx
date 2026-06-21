import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
vi.mock("@/lib/api", () => ({ api: { get: (...a: unknown[]) => get(...a) } }));

import { useTenants } from "./use-tenants";
import { useTenantUsers } from "./use-tenant-users";

beforeEach(() => vi.clearAllMocks());

describe("useTenants", () => {
  it("fetches the tenant list", async () => {
    get.mockResolvedValueOnce({ data: [{ id: "t1" }] });
    const { result } = renderHook(() => useTenants(), { wrapper: wrapperWith(makeQueryClient()) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/auth/tenants");
  });
});

describe("useTenantUsers", () => {
  it("does not fetch while disabled (dialog closed)", () => {
    renderHook(() => useTenantUsers(false), { wrapper: wrapperWith(makeQueryClient()) });
    expect(get).not.toHaveBeenCalled();
  });

  it("fetches the tenant's users once enabled", async () => {
    get.mockResolvedValueOnce({ data: [{ id: "u1" }] });
    const { result } = renderHook(() => useTenantUsers(true), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/auth/users");
  });
});
