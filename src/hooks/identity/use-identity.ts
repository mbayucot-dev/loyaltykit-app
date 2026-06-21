import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { api } from "@/lib/api";
import type { IdentityResponse } from "@/types";

// Shared logic for the identity-swapping actions (switch tenant / impersonate / stop).
// Pushes the new token + user into the NextAuth session, then invalidates all queries.
function useIdentityMutation(request: (arg: any) => Promise<IdentityResponse>) {
  const { update } = useSession();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: request,
    onSuccess: async (data) => {
      await update({ accessToken: data.accessToken, user: data.user });
      // Identity changed — drop all cached server state so it refetches.
      await qc.invalidateQueries();
    },
  });
}

export function useSwitchTenant() {
  return useIdentityMutation((tenantId: string) =>
    api.post<IdentityResponse>("/auth/switch-tenant", { tenantId }).then((r) => r.data),
  );
}

export function useImpersonate() {
  return useIdentityMutation((userId: string) =>
    api.post<IdentityResponse>("/auth/impersonate", { userId }).then((r) => r.data),
  );
}

export function useStopImpersonation() {
  return useIdentityMutation(() =>
    api.post<IdentityResponse>("/auth/stop-impersonation").then((r) => r.data),
  );
}
