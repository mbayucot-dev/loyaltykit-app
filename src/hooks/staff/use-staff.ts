"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PermissionCatalog, PermissionGrant, Role, StaffUser } from "@/types";

export const staffQueries = {
  list: () => ({
    queryKey: ["staff"] as const,
    queryFn: () => api.get<StaffUser[]>("/staff").then((r) => r.data),
  }),
  catalog: () => ({
    queryKey: ["staff", "catalog"] as const,
    queryFn: () => api.get<PermissionCatalog>("/staff/catalog").then((r) => r.data),
  }),
};

export function useStaff(enabled = true) {
  return useQuery({ ...staffQueries.list(), enabled });
}
export function useStaffCatalog(enabled = true) {
  return useQuery({ ...staffQueries.catalog(), enabled });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      api.patch(`/staff/${id}/role`, { role }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff"] }),
  });
}

export function useSetGrants() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, grants }: { id: string; grants: PermissionGrant[] }) =>
      api.put(`/staff/${id}/grants`, { grants }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff"] }),
  });
}
