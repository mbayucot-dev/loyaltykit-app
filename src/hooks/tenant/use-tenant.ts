import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Tenant } from "@/types";

export const tenantQueries = {
  me: () => ({
    queryKey: ["tenant", "me"] as const,
    queryFn: () => api.get<Tenant>("/tenants/me").then((r) => r.data),
  }),
};

export function useTenant() {
  return useQuery(tenantQueries.me());
}

export function useUpdateTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; logoUrl?: string | null }) =>
      api.patch<Tenant>("/tenants/me", input).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tenant"] }),
  });
}
