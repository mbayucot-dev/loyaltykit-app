import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
const patch = vi.fn();
const put = vi.fn();
vi.mock("@/lib/api", () => ({
  api: {
    get: (...a: unknown[]) => get(...a),
    patch: (...a: unknown[]) => patch(...a),
    put: (...a: unknown[]) => put(...a),
  },
}));

import { staffQueries, useStaff, useStaffCatalog, useUpdateRole, useSetGrants } from "./use-staff";

beforeEach(() => vi.clearAllMocks());

describe("staffQueries", () => {
  it("exposes list + catalog keys", () => {
    expect(staffQueries.list().queryKey).toEqual(["staff"]);
    expect(staffQueries.catalog().queryKey).toEqual(["staff", "catalog"]);
  });
});

describe("queries gated by `enabled`", () => {
  it("useStaff does not fetch when disabled", () => {
    renderHook(() => useStaff(false), { wrapper: wrapperWith(makeQueryClient()) });
    expect(get).not.toHaveBeenCalled();
  });

  it("useStaff fetches the roster when enabled", async () => {
    get.mockResolvedValueOnce({ data: [] });
    const { result } = renderHook(() => useStaff(true), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/staff");
  });

  it("useStaffCatalog does not fetch when disabled", () => {
    renderHook(() => useStaffCatalog(false), { wrapper: wrapperWith(makeQueryClient()) });
    expect(get).not.toHaveBeenCalled();
  });
});

describe("mutations", () => {
  it("updates a role and invalidates the staff key", async () => {
    patch.mockResolvedValueOnce({ data: {} });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateRole(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync({ id: "u1", role: "MANAGER" });
    });
    expect(patch).toHaveBeenCalledWith("/staff/u1/role", { role: "MANAGER" });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["staff"] });
  });

  it("PUTs grants and invalidates the staff key", async () => {
    put.mockResolvedValueOnce({ data: {} });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSetGrants(), { wrapper: wrapperWith(client) });
    const grants = [{ subject: "Member", action: "delete", effect: "DENY" as const }];
    await act(async () => {
      await result.current.mutateAsync({ id: "u1", grants });
    });
    expect(put).toHaveBeenCalledWith("/staff/u1/grants", { grants });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["staff"] });
  });
});
