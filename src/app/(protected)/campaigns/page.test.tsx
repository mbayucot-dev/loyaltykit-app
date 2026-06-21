import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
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

vi.mock("@/hooks/campaigns/use-campaigns", () => ({
  useCampaigns: () => ({
    data: { data: [activeCampaign], total: 1, page: 1, limit: 20 },
    isLoading: false,
    isError: false,
  }),
  useUpdateCampaignStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRunCampaign: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteCampaign: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/use-realtime", () => ({ useRealtimeRewards: () => {} }));

import CampaignsPage from "./page";

beforeEach(() => vi.clearAllMocks());

describe("CampaignsPage RBAC gating", () => {
  it("shows lifecycle + edit + delete actions for a role that can manage Campaigns", () => {
    ability = createMongoAbility([{ action: "manage", subject: "Campaign" }]);
    render(<CampaignsPage />);
    expect(screen.getByRole("link", { name: /new campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /run now/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /end/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument();
  });

  it("hides all lifecycle + mutation actions for a read-only role", () => {
    ability = createMongoAbility([{ action: "read", subject: "Campaign" }]);
    render(<CampaignsPage />);
    expect(screen.queryByRole("link", { name: /new campaign/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /run now/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /end/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();
    // The campaign row still renders.
    expect(screen.getByText("June Treat")).toBeInTheDocument();
  });

  it("allows lifecycle changes via `update` while hiding delete without `delete`", () => {
    ability = createMongoAbility([{ action: "update", subject: "Campaign" }]);
    render(<CampaignsPage />);
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /edit/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();
  });
});
