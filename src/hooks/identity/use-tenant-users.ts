import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { TenantUser } from "@/types";

export function useTenantUsers(enabled: boolean) {
  return useQuery({
    queryKey: ["tenant-users"],
    queryFn: () => api.get<TenantUser[]>("/auth/users").then((r) => r.data),
    enabled,
    staleTime: 30_000,
  });
}
