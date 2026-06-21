import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  AudiencePreview,
  Campaign,
  CampaignFrequency,
  CampaignStatus,
  PaginatedResponse,
} from "@/types";

export type CampaignListParams = {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  dir?: string;
};

export const campaignQueries = {
  all: () => ({ queryKey: ["campaigns"] as const }),
  list: (params: CampaignListParams = {}) => {
    const { page = 1, limit = 20, search = "", sort = "", dir = "" } = params;
    return {
      queryKey: ["campaigns", "list", page, limit, search, sort, dir] as const,
      queryFn: () =>
        api
          .get<PaginatedResponse<Campaign>>("/campaigns", {
            params: {
              page,
              limit,
              ...(search && { search }),
              ...(sort && { sort }),
              ...(dir && { dir }),
            },
          })
          .then((r) => r.data),
      staleTime: 15_000,
      placeholderData: keepPreviousData,
    };
  },
  detail: (id: string) => ({
    queryKey: ["campaigns", "detail", id] as const,
    queryFn: () => api.get<Campaign>(`/campaigns/${id}`).then((r) => r.data),
  }),
};

export function useCampaigns(params: CampaignListParams = {}) {
  return useQuery(campaignQueries.list(params));
}

export function useCampaign(id: string | undefined) {
  return useQuery({ ...campaignQueries.detail(id ?? ""), enabled: !!id });
}

export type CampaignInput = {
  name: string;
  frequency: CampaignFrequency;
  minAge?: number | null;
  maxAge?: number | null;
  birthMonth?: number | null;
  startsAt: string;
  endsAt: string;
  rewardIds: string[];
};

export function useCreateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CampaignInput) =>
      api.post<Campaign>("/campaigns", input).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(campaignQueries.all()),
  });
}

export function useUpdateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      version,
      ...input
    }: Partial<CampaignInput> & { id: string; version: number }) =>
      api.patch<Campaign>(`/campaigns/${id}`, { ...input, version }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(campaignQueries.all()),
  });
}

export function useUpdateCampaignStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      version,
    }: {
      id: string;
      status: CampaignStatus;
      version: number;
    }) => api.patch<Campaign>(`/campaigns/${id}/status`, { status, version }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(campaignQueries.all()),
  });
}

export function useRunCampaign() {
  return useMutation({
    mutationFn: (id: string) => api.post(`/campaigns/${id}/run`).then((r) => r.data),
  });
}

export function useDeleteCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/campaigns/${id}`),
    onSuccess: () => qc.invalidateQueries(campaignQueries.all()),
  });
}

// Live audience preview for the campaign builder.
export function usePreviewAudience(filter: {
  minAge?: number | null;
  maxAge?: number | null;
  birthMonth?: number | null;
}) {
  return useQuery({
    queryKey: ["audience-preview", filter] as const,
    queryFn: () =>
      api.post<AudiencePreview>("/campaigns/preview-audience", filter).then((r) => r.data),
    staleTime: 5_000,
  });
}
