import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
const post = vi.fn();
const patch = vi.fn();
const del = vi.fn();
vi.mock("@/lib/api", () => ({
  api: {
    get: (...a: unknown[]) => get(...a),
    post: (...a: unknown[]) => post(...a),
    patch: (...a: unknown[]) => patch(...a),
    delete: (...a: unknown[]) => del(...a),
  },
}));

import {
  memberQueries,
  useMembers,
  useCreateMember,
  useUpdateMember,
  useDeleteMember,
} from "./use-members";

beforeEach(() => vi.clearAllMocks());

describe("memberQueries", () => {
  it("namespaces list keys by page + limit + search + sort + dir", () => {
    expect(memberQueries.all().queryKey).toEqual(["members"]);
    expect(
      memberQueries.list({ page: 2, search: "ann", sort: "email", dir: "asc" }).queryKey,
    ).toEqual(["members", "list", 2, 20, "ann", "email", "asc"]);
    expect(memberQueries.list().queryKey).toEqual(["members", "list", 1, 20, "", "", ""]);
  });
});

describe("useMembers", () => {
  it("passes page + limit and omits search/sort/dir when blank", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(() => useMembers({ page: 1 }), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/members", { params: { page: 1, limit: 20 } });
  });

  it("includes search when provided", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(() => useMembers({ page: 2, search: "bob" }), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/members", { params: { page: 2, limit: 20, search: "bob" } });
  });

  it("forwards sort + dir to the server", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(
      () => useMembers({ page: 1, sort: "pointsBalance", dir: "desc" }),
      {
        wrapper: wrapperWith(makeQueryClient()),
      },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/members", {
      params: { page: 1, limit: 20, sort: "pointsBalance", dir: "desc" },
    });
  });
});

describe("member mutations", () => {
  it("creates and invalidates the members root", async () => {
    post.mockResolvedValueOnce({ data: { id: "m1" } });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useCreateMember(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync({ email: "a@b.io", birthDate: "1990-01-01" });
    });
    expect(post).toHaveBeenCalledWith("/members", { email: "a@b.io", birthDate: "1990-01-01" });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["members"] });
  });

  it("patches by id without leaking the id into the body", async () => {
    patch.mockResolvedValueOnce({ data: { id: "m1" } });
    const { result } = renderHook(() => useUpdateMember(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await act(async () => {
      await result.current.mutateAsync({ id: "m1", email: "a@b.io", birthDate: "1990-01-01" });
    });
    expect(patch).toHaveBeenCalledWith("/members/m1", { email: "a@b.io", birthDate: "1990-01-01" });
  });

  it("deletes by id and invalidates", async () => {
    del.mockResolvedValueOnce({ data: {} });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useDeleteMember(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync("m1");
    });
    expect(del).toHaveBeenCalledWith("/members/m1");
    expect(spy).toHaveBeenCalledWith({ queryKey: ["members"] });
  });
});
