import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMongoAbility } from "@casl/ability";
import type { AppAbility } from "@/hooks/abilities/use-ability";
import type { Reward } from "@/types";

let ability: AppAbility;
vi.mock("@/hooks/abilities/use-ability", () => ({
  useAbility: () => ({ ability, role: "MANAGER", isLoading: false }),
}));

const reward: Reward = {
  id: "r1",
  refCode: "R-1",
  tenantId: "t1",
  name: "Gift Card",
  type: "VOUCHER",
  pointsValue: null,
  voucherValue: "$10",
  merchant: "Acme",
  validFrom: "2024-01-01T00:00:00Z",
  validTo: "2024-12-31T00:00:00Z",
  version: 1,
  createdAt: "",
  updatedAt: "",
};

vi.mock("@/hooks/rewards/use-rewards", () => ({
  useRewards: () => ({
    data: { data: [reward], total: 1, page: 1, limit: 20 },
    isLoading: false,
    isError: false,
  }),
  useDeleteReward: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/components/rewards/reward-modal", () => ({ RewardModal: () => null }));

import RewardsPage from "./page";

beforeEach(() => vi.clearAllMocks());

describe("RewardsPage RBAC gating", () => {
  it("shows New / Edit / Delete for a role that can manage Rewards", async () => {
    const user = userEvent.setup();
    ability = createMongoAbility([{ action: "manage", subject: "Reward" }]);
    render(<RewardsPage />);
    expect(screen.getByRole("button", { name: /new reward/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Actions for Gift Card" }));
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument();
  });

  it("hides every mutating action for a read-only role", () => {
    ability = createMongoAbility([{ action: "read", subject: "Reward" }]);
    render(<RewardsPage />);
    expect(screen.queryByRole("button", { name: /new reward/i })).not.toBeInTheDocument();
    // Read-only: RowActions has no items, so no trigger renders at all.
    expect(screen.queryByRole("button", { name: /actions for/i })).not.toBeInTheDocument();
    expect(screen.getByText("Gift Card")).toBeInTheDocument();
  });
});
