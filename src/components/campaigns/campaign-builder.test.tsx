import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Campaign } from "@/types";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

vi.mock("@/hooks/rewards/use-rewards", () => ({
  useRewards: () => ({
    data: {
      data: [{ id: "r1", name: "Gift Card", type: "VOUCHER" }],
      total: 1,
      page: 1,
      limit: 100,
    },
  }),
}));

const createMutate = vi.fn();
const updateMutate = vi.fn();
vi.mock("@/hooks/campaigns/use-campaigns", () => ({
  useCreateCampaign: () => ({ mutateAsync: createMutate, isPending: false }),
  useUpdateCampaign: () => ({ mutateAsync: updateMutate, isPending: false }),
  usePreviewAudience: () => ({ data: { count: 42, sample: [] }, isLoading: false }),
}));

// Pass the filter through unchanged so the preview reads synchronously.
vi.mock("@/hooks/use-debounce", () => ({ useDebounce: (v: unknown) => v }));

// The real DatePicker is a popover+calendar; swap it for a plain date input so the builder's
// submit logic can be driven directly.
vi.mock("@/components/ui/date-picker", () => ({
  DatePicker: ({
    id,
    value,
    onChange,
  }: {
    id?: string;
    value: string;
    onChange: (v: string) => void;
  }) => <input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} />,
}));

const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: (...a: unknown[]) => toastError(...a) },
}));

import { CampaignBuilder } from "./campaign-builder";

beforeEach(() => vi.clearAllMocks());

describe("CampaignBuilder", () => {
  it("shows the live audience count", () => {
    render(<CampaignBuilder />);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("rejects submit when required fields or a reward are missing", async () => {
    const user = userEvent.setup();
    render(<CampaignBuilder />);
    await user.click(screen.getByRole("button", { name: /create campaign/i }));
    // Validation now surfaces inline via FormMessage instead of a toast.
    expect(await screen.findByText(/campaign name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/select at least one reward/i)).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("rejects submit when the end date is before the start date", async () => {
    const user = userEvent.setup();
    render(<CampaignBuilder />);

    await user.type(screen.getByLabelText(/campaign name/i), "Bad Range");
    await user.type(screen.getByLabelText(/^starts/i), "2024-06-30");
    await user.type(screen.getByLabelText(/^ends/i), "2024-06-01");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /create campaign/i }));

    expect(
      await screen.findByText(/end date must be on or after the start date/i),
    ).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("creates a campaign with name, dates and a selected reward, then routes back", async () => {
    createMutate.mockResolvedValueOnce({});
    const user = userEvent.setup();
    render(<CampaignBuilder />);

    await user.type(screen.getByLabelText(/campaign name/i), "June Treat");
    await user.type(screen.getByLabelText(/^starts/i), "2024-06-01");
    await user.type(screen.getByLabelText(/^ends/i), "2024-06-30");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /create campaign/i }));

    await waitFor(() => expect(createMutate).toHaveBeenCalledOnce());
    expect(createMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "June Treat",
        startsAt: "2024-06-01",
        endsAt: "2024-06-30",
        rewardIds: ["r1"],
      }),
    );
    expect(push).toHaveBeenCalledWith("/campaigns");
  });

  it("pre-fills and updates an existing campaign with its version", async () => {
    updateMutate.mockResolvedValueOnce({});
    const campaign: Campaign = {
      id: "c1",
      refCode: "C-1",
      tenantId: "t1",
      name: "Existing",
      status: "DRAFT",
      frequency: "ONCE",
      minAge: null,
      maxAge: null,
      birthMonth: 6,
      startsAt: "2024-06-01T00:00:00Z",
      endsAt: "2024-06-30T00:00:00Z",
      version: 5,
      createdAt: "",
      updatedAt: "",
      rewards: [{ reward: { id: "r1" } as never }],
    };
    const user = userEvent.setup();
    render(<CampaignBuilder campaign={campaign} />);

    expect(screen.getByLabelText(/campaign name/i)).toHaveValue("Existing");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(updateMutate).toHaveBeenCalledOnce());
    expect(updateMutate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "c1", version: 5, rewardIds: ["r1"] }),
    );
  });
});
