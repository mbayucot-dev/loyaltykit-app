import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { AbilityRule, AbilitiesResponse } from "@/types";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
vi.mock("@/lib/api", () => ({ api: { get: (...a: unknown[]) => get(...a) } }));

import { useAbility } from "./use-ability";

function mockRules(role: AbilitiesResponse["role"], rules: AbilityRule[]) {
  get.mockResolvedValue({ data: { role, rules } satisfies AbilitiesResponse });
}

async function loadAbility() {
  const client = makeQueryClient();
  const { result } = renderHook(() => useAbility(), { wrapper: wrapperWith(client) });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  return result;
}

describe("useAbility", () => {
  beforeEach(() => vi.clearAllMocks());

  it("grants everything for an admin's `manage all` rule", async () => {
    mockRules("ADMIN", [{ action: "manage", subject: "all" }]);
    const result = await loadAbility();

    expect(result.current.role).toBe("ADMIN");
    expect(result.current.ability.can("create", "Campaign")).toBe(true);
    expect(result.current.ability.can("delete", "Member")).toBe(true);
    expect(result.current.ability.can("manage", "User")).toBe(true);
  });

  it("allows scoped actions but denies others for a manager", async () => {
    mockRules("MANAGER", [
      { action: ["create", "update"], subject: ["Member", "Reward", "Campaign"] },
    ]);
    const result = await loadAbility();

    expect(result.current.ability.can("create", "Member")).toBe(true);
    expect(result.current.ability.can("update", "Campaign")).toBe(true);
    expect(result.current.ability.can("delete", "Member")).toBe(false); // not granted
    expect(result.current.ability.can("manage", "User")).toBe(false); // staff admin hidden
  });

  it("denies all mutations for a member with read-only rules", async () => {
    mockRules("MEMBER", [
      { action: "read", subject: ["Member", "Reward", "Campaign", "Transaction"] },
    ]);
    const result = await loadAbility();

    expect(result.current.ability.can("read", "Reward")).toBe(true);
    expect(result.current.ability.can("create", "Reward")).toBe(false);
    expect(result.current.ability.can("update", "Member")).toBe(false);
    expect(result.current.ability.can("delete", "Campaign")).toBe(false);
  });

  it("honours an inverted (deny) rule layered over a manage grant", async () => {
    mockRules("MANAGER", [
      { action: "manage", subject: "Member" },
      { action: "delete", subject: "Member", inverted: true },
    ]);
    const result = await loadAbility();

    expect(result.current.ability.can("create", "Member")).toBe(true);
    expect(result.current.ability.can("delete", "Member")).toBe(false); // explicit deny wins
  });

  it("denies everything before the rules have loaded (empty ability)", () => {
    get.mockReturnValue(new Promise(() => {})); // never resolves
    const client = makeQueryClient();
    const { result } = renderHook(() => useAbility(), { wrapper: wrapperWith(client) });
    expect(result.current.ability.can("create", "Member")).toBe(false);
  });
});
