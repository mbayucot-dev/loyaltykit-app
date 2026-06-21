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
  rewardQueries,
  useRewards,
  useCreateReward,
  useUpdateReward,
  useDeleteReward,
} from "./use-rewards";

beforeEach(() => vi.clearAllMocks());

describe("rewardQueries", () => {
  it("encodes the full param tuple in the list key", () => {
    expect(rewardQueries.all().queryKey).toEqual(["rewards"]);
    expect(
      rewardQueries.list({ page: 3, search: "gift", sort: "name", dir: "asc" }).queryKey,
    ).toEqual(["rewards", "list", 3, 20, "gift", "name", "asc"]);
  });
});

describe("useRewards", () => {
  it("omits empty search/sort/dir from the request params", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(() => useRewards({ page: 1 }), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/rewards", { params: { page: 1, limit: 20 } });
  });

  it("forwards search/sort/dir when present", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(
      () => useRewards({ page: 1, search: "x", sort: "name", dir: "desc" }),
      {
        wrapper: wrapperWith(makeQueryClient()),
      },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/rewards", {
      params: { page: 1, limit: 20, search: "x", sort: "name", dir: "desc" },
    });
  });
});

describe("reward mutations", () => {
  it("creates and invalidates", async () => {
    post.mockResolvedValueOnce({ data: { id: "r1" } });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useCreateReward(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync({
        name: "X",
        type: "POINTS",
        validFrom: "2024-01-01",
        validTo: "2024-12-31",
      });
    });
    expect(post).toHaveBeenCalledWith(
      "/rewards",
      expect.objectContaining({ name: "X", type: "POINTS" }),
    );
    expect(spy).toHaveBeenCalledWith({ queryKey: ["rewards"] });
  });

  it("sends the optimistic-concurrency `version` on update, keeping id out of the body", async () => {
    patch.mockResolvedValueOnce({ data: { id: "r1" } });
    const { result } = renderHook(() => useUpdateReward(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await act(async () => {
      await result.current.mutateAsync({ id: "r1", version: 4, name: "Y" });
    });
    expect(patch).toHaveBeenCalledWith("/rewards/r1", { name: "Y", version: 4 });
  });

  it("deletes by id and invalidates", async () => {
    del.mockResolvedValueOnce({ data: {} });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useDeleteReward(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync("r1");
    });
    expect(del).toHaveBeenCalledWith("/rewards/r1");
    expect(spy).toHaveBeenCalledWith({ queryKey: ["rewards"] });
  });
});
