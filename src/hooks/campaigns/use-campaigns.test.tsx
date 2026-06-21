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
  campaignQueries,
  useCampaigns,
  useCampaign,
  useCreateCampaign,
  useUpdateCampaign,
  useUpdateCampaignStatus,
  useRunCampaign,
  useDeleteCampaign,
  usePreviewAudience,
} from "./use-campaigns";

const baseInput = {
  name: "June",
  frequency: "ONCE" as const,
  minAge: null,
  maxAge: null,
  birthMonth: 6,
  startsAt: "2024-06-01",
  endsAt: "2024-06-30",
  rewardIds: ["r1"],
};

beforeEach(() => vi.clearAllMocks());

describe("campaignQueries", () => {
  it("builds list + detail keys", () => {
    expect(campaignQueries.all().queryKey).toEqual(["campaigns"]);
    expect(campaignQueries.list({ page: 2, search: "x" }).queryKey).toEqual([
      "campaigns",
      "list",
      2,
      20,
      "x",
      "",
      "",
    ]);
    expect(campaignQueries.detail("c1").queryKey).toEqual(["campaigns", "detail", "c1"]);
  });
});

describe("queries", () => {
  it("useCampaigns forwards only the non-empty params", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(() => useCampaigns({ page: 1 }), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/campaigns", { params: { page: 1, limit: 20 } });
  });

  it("useCampaign is disabled without an id", () => {
    renderHook(() => useCampaign(undefined), { wrapper: wrapperWith(makeQueryClient()) });
    expect(get).not.toHaveBeenCalled();
  });

  it("useCampaign fetches the detail when given an id", async () => {
    get.mockResolvedValueOnce({ data: { id: "c1" } });
    const { result } = renderHook(() => useCampaign("c1"), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/campaigns/c1");
  });
});

describe("mutations", () => {
  it("creates and invalidates", async () => {
    post.mockResolvedValueOnce({ data: { id: "c1" } });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useCreateCampaign(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync(baseInput);
    });
    expect(post).toHaveBeenCalledWith("/campaigns", baseInput);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["campaigns"] });
  });

  it("update appends `version` for optimistic concurrency and drops id from the body", async () => {
    patch.mockResolvedValueOnce({ data: { id: "c1" } });
    const { result } = renderHook(() => useUpdateCampaign(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await act(async () => {
      await result.current.mutateAsync({ id: "c1", version: 7, name: "Renamed" });
    });
    expect(patch).toHaveBeenCalledWith("/campaigns/c1", { name: "Renamed", version: 7 });
  });

  it("status update posts status + version to the status endpoint", async () => {
    patch.mockResolvedValueOnce({ data: { id: "c1" } });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateCampaignStatus(), {
      wrapper: wrapperWith(client),
    });
    await act(async () => {
      await result.current.mutateAsync({ id: "c1", status: "ACTIVE", version: 2 });
    });
    expect(patch).toHaveBeenCalledWith("/campaigns/c1/status", { status: "ACTIVE", version: 2 });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["campaigns"] });
  });

  it("run hits the run endpoint (fire-and-forget, no invalidation)", async () => {
    post.mockResolvedValueOnce({ data: {} });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useRunCampaign(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync("c1");
    });
    expect(post).toHaveBeenCalledWith("/campaigns/c1/run");
    expect(spy).not.toHaveBeenCalled();
  });

  it("deletes and invalidates", async () => {
    del.mockResolvedValueOnce({ data: {} });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useDeleteCampaign(), { wrapper: wrapperWith(client) });
    await act(async () => {
      await result.current.mutateAsync("c1");
    });
    expect(del).toHaveBeenCalledWith("/campaigns/c1");
    expect(spy).toHaveBeenCalledWith({ queryKey: ["campaigns"] });
  });
});

describe("usePreviewAudience", () => {
  it("posts the filter and keys the query by it", async () => {
    post.mockResolvedValueOnce({ data: { count: 5, sample: [] } });
    const filter = { minAge: 18, maxAge: null, birthMonth: 6 };
    const { result } = renderHook(() => usePreviewAudience(filter), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(post).toHaveBeenCalledWith("/campaigns/preview-audience", filter);
    expect(result.current.data?.count).toBe(5);
  });
});
