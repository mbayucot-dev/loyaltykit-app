import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMongoAbility } from "@casl/ability";
import type { AppAbility } from "@/hooks/abilities/use-ability";
import type { Campaign } from "@/types";

let ability: AppAbility;
vi.mock("@/hooks/abilities/use-ability", () => ({
  useAbility: () => ({ ability, role: "MANAGER", isLoading: false }),
}));

const activeCampaign: Campaign = {
  id: "c1",
  refCode: "C-1",
  tenantId: "t1",
  name: "June Treat",
  status: "ACTIVE",
  frequency: "ONCE",
  minAge: null,
  maxAge: null,
  birthMonth: 6,
  startsAt: "2024-06-01T00:00:00Z",
  endsAt: "2024-06-30T00:00:00Z",
  version: 1,
  createdAt: "",
  updatedAt: "",
  rewards: [],
};

// A never-resolving status mutation keeps the cluster in its pending state for assertions.
const statusMutate = vi.fn(() => new Promise(() => {}));
vi.mock("@/hooks/campaigns/use-campaigns", () => ({
  useCampaigns: () => ({
    data: { data: [activeCampaign], total: 1, page: 1, limit: 20 },
    isLoading: false,
    isError: false,
  }),
  useUpdateCampaignStatus: () => ({ mutateAsync: statusMutate, isPending: false }),
  useRunCampaign: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteCampaign: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/use-realtime", () => ({ useRealtimeRewards: () => {} }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import CampaignsPage from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  ability = createMongoAbility([{ action: "manage", subject: "Campaign" }]);
});

describe("CampaignsPage lifecycle pending state", () => {
  it("disables the whole cluster and shows a spinner on the active action while a lifecycle mutation is in flight", async () => {
    const user = userEvent.setup();
    render(<CampaignsPage />);

    await user.click(screen.getByRole("button", { name: /pause/i }));

    // Mutation fired once and the cluster locks down while it's in flight.
    // (react-table re-renders new button nodes, so re-query rather than hold a stale ref.)
    await waitFor(() => expect(statusMutate).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByRole("button", { name: /pause/i })).toBeDisabled());
    expect(screen.getByRole("button", { name: /end/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /run now/i })).toBeDisabled();

    // The active action shows the spinner (animate-spin lands on a child svg).
    expect(
      screen.getByRole("button", { name: /pause/i }).querySelector(".animate-spin"),
    ).toBeInTheDocument();
    // Other lifecycle actions keep their own icon — no spinner.
    expect(
      screen.getByRole("button", { name: /end/i }).querySelector(".animate-spin"),
    ).not.toBeInTheDocument();

    // A second click can't re-fire the mutation while it's pending.
    await user.click(screen.getByRole("button", { name: /pause/i }));
    expect(statusMutate).toHaveBeenCalledOnce();
  });
});
