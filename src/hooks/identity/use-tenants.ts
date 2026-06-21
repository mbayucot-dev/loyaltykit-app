import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Tenant } from "@/types";

export function useTenants() {
  return useQuery({
    queryKey: ["tenants"],
    queryFn: () => api.get<Tenant[]>("/auth/tenants").then((r) => r.data),
    staleTime: 60_000,
  });
}
