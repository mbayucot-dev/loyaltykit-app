import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PaginatedResponse, Reward, RewardType } from "@/types";

export type RewardListParams = {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  dir?: string;
};

export const rewardQueries = {
  all: () => ({ queryKey: ["rewards"] as const }),
  list: (params: RewardListParams = {}) => {
    const { page = 1, limit = 20, search = "", sort = "", dir = "" } = params;
    return {
      queryKey: ["rewards", "list", page, limit, search, sort, dir] as const,
      queryFn: () =>
        api
          .get<PaginatedResponse<Reward>>("/rewards", {
            params: {
              page,
              limit,
              ...(search && { search }),
              ...(sort && { sort }),
              ...(dir && { dir }),
            },
          })
          .then((r) => r.data),
      staleTime: 30_000,
      placeholderData: keepPreviousData,
    };
  },
};

export function useRewards(params: RewardListParams = {}) {
  return useQuery(rewardQueries.list(params));
}

type RewardInput = {
  name: string;
  type: RewardType;
  pointsValue?: number | null;
  voucherValue?: string | null;
  merchant?: string | null;
  validFrom: string;
  validTo: string;
};

export function useCreateReward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RewardInput) => api.post<Reward>("/rewards", input).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(rewardQueries.all()),
  });
}

export function useUpdateReward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      version,
      ...input
    }: Partial<RewardInput> & { id: string; version: number }) =>
      api.patch<Reward>(`/rewards/${id}`, { ...input, version }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(rewardQueries.all()),
  });
}

export function useDeleteReward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/rewards/${id}`),
    onSuccess: () => qc.invalidateQueries(rewardQueries.all()),
  });
}
