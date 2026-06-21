import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PaginatedResponse, RewardTransaction } from "@/types";

export type TxListParams = {
  page?: number;
  limit?: number;
  campaignId?: string;
  memberId?: string;
  search?: string;
  type?: string;
  dir?: string;
};

export const transactionQueries = {
  all: () => ({ queryKey: ["transactions"] as const }),
  list: (params: TxListParams = {}) => {
    const { page = 1, limit = 20, campaignId, memberId, search = "", type = "", dir = "" } = params;
    return {
      queryKey: [
        "transactions",
        "list",
        page,
        limit,
        campaignId ?? "",
        memberId ?? "",
        search,
        type,
        dir,
      ] as const,
      queryFn: () =>
        api
          .get<PaginatedResponse<RewardTransaction>>("/transactions", {
            params: {
              page,
              limit,
              ...(campaignId && { campaignId }),
              ...(memberId && { memberId }),
              ...(search && { search }),
              ...(type && { type }),
              ...(dir && { dir }),
            },
          })
          .then((r) => r.data),
      placeholderData: keepPreviousData,
    };
  },
};

export function useTransactions(params: TxListParams = {}) {
  return useQuery(transactionQueries.list(params));
}
