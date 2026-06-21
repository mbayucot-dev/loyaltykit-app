import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Member, PaginatedResponse } from "@/types";

export type MemberListParams = {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  dir?: string;
};

export const memberQueries = {
  all: () => ({ queryKey: ["members"] as const }),
  list: (params: MemberListParams = {}) => {
    const { page = 1, limit = 20, search = "", sort = "", dir = "" } = params;
    return {
      queryKey: ["members", "list", page, limit, search, sort, dir] as const,
      queryFn: () =>
        api
          .get<PaginatedResponse<Member>>("/members", {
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

export function useMembers(params: MemberListParams = {}) {
  return useQuery(memberQueries.list(params));
}

type MemberInput = {
  email: string;
  firstName?: string;
  lastName?: string;
  birthDate: string;
};

export function useCreateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MemberInput) => api.post<Member>("/members", input).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(memberQueries.all()),
  });
}

export function useUpdateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: MemberInput & { id: string }) =>
      api.patch<Member>(`/members/${id}`, input).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries(memberQueries.all()),
  });
}

export function useDeleteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/members/${id}`),
    onSuccess: () => qc.invalidateQueries(memberQueries.all()),
  });
}
