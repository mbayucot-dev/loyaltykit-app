import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
vi.mock("@/lib/api", () => ({ api: { get: (...a: unknown[]) => get(...a) } }));

import { transactionQueries, useTransactions } from "./use-transactions";

beforeEach(() => vi.clearAllMocks());

describe("transactionQueries", () => {
  it("encodes every filter slot in the list key", () => {
    expect(transactionQueries.all().queryKey).toEqual(["transactions"]);
    expect(transactionQueries.list({ page: 2, campaignId: "c1", type: "POINTS" }).queryKey).toEqual(
      ["transactions", "list", 2, 20, "c1", "", "", "POINTS", ""],
    );
  });
});

describe("useTransactions", () => {
  it("omits blank filters from the request", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(() => useTransactions({ page: 1 }), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/transactions", { params: { page: 1, limit: 20 } });
  });

  it("forwards campaignId, type and dir when set", async () => {
    get.mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 20 } });
    const { result } = renderHook(
      () => useTransactions({ page: 1, campaignId: "c1", type: "VOUCHER", dir: "desc" }),
      { wrapper: wrapperWith(makeQueryClient()) },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/transactions", {
      params: { page: 1, limit: 20, campaignId: "c1", type: "VOUCHER", dir: "desc" },
    });
  });
});
