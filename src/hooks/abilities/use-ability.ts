"use client";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { createMongoAbility, type MongoAbility, type RawRuleOf } from "@casl/ability";
import { api } from "@/lib/api";
import type { AbilitiesResponse } from "@/types";

export type AppAbility = MongoAbility<[string, string]>;

/** Fetches the current user's effective CASL rules and rebuilds an Ability for UI gating. */
export function useAbility() {
  const query = useQuery({
    queryKey: ["abilities"],
    queryFn: () => api.get<AbilitiesResponse>("/abilities").then((r) => r.data),
    staleTime: 60_000,
  });
  const ability = useMemo<AppAbility>(
    () => createMongoAbility((query.data?.rules ?? []) as RawRuleOf<AppAbility>[]),
    [query.data],
  );
  return { ability, role: query.data?.role, isLoading: query.isLoading };
}
