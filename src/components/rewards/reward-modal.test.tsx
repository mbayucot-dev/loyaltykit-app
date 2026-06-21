import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Reward } from "@/types";

// The real DatePicker is a Radix popover calendar (a coverage-excluded ui/ primitive exercised
// by Playwright); driving its month-paging in jsdom is slow and timeout-flaky under full-suite
// load. Mock it as a native <input type="date"> so FormControl's id/aria still land on it and
// getByLabelText keeps working; a single fireEvent.change sets the ISO value the form reads.
vi.mock("@/components/ui/date-picker", () => ({
  DatePicker: ({ value, onChange, ...props }: { value: string; onChange: (v: string) => void }) => (
    <input type="date" value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
  ),
}));

const createMutate = vi.fn();
const updateMutate = vi.fn();
vi.mock("@/hooks/rewards/use-rewards", () => ({
  useCreateReward: () => ({ mutateAsync: createMutate, isPending: false }),
  useUpdateReward: () => ({ mutateAsync: updateMutate, isPending: false }),
}));
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import { RewardModal } from "./reward-modal";

beforeEach(() => vi.clearAllMocks());

describe("RewardModal", () => {
  it("blocks submit for a POINTS reward with no points value", async () => {
    const user = userEvent.setup();
    render(<RewardModal mode="create" open onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/^name/i), "Bonus");
    fireEvent.change(screen.getByLabelText(/valid from/i), { target: { value: "2024-01-01" } });
    fireEvent.change(screen.getByLabelText(/valid to/i), { target: { value: "2024-12-31" } });
    await user.click(screen.getByRole("button", { name: /^create$/i }));

    // A validation error appears under the points field and the mutation never fires.
    expect(await screen.findByText(/points value required/i)).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("swaps the conditional field to a voucher value when type is VOUCHER", async () => {
    const user = userEvent.setup();
    render(<RewardModal mode="create" open onClose={vi.fn()} />);

    // shadcn Select is a Radix listbox: open the trigger, then pick the option.
    await user.click(screen.getByRole("combobox", { name: /type/i }));
    await user.click(await screen.findByRole("option", { name: "Voucher" }));

    expect(screen.getByLabelText(/voucher value/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/points value/i)).not.toBeInTheDocument();
  });

  it("creates a points reward with valid input", async () => {
    createMutate.mockResolvedValueOnce({});
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<RewardModal mode="create" open onClose={onClose} />);

    await user.type(screen.getByLabelText(/^name/i), "Bonus");
    await user.type(screen.getByLabelText(/points value/i), "50");
    fireEvent.change(screen.getByLabelText(/valid from/i), { target: { value: "2024-01-01" } });
    fireEvent.change(screen.getByLabelText(/valid to/i), { target: { value: "2024-12-31" } });
    await user.click(screen.getByRole("button", { name: /^create$/i }));

    await waitFor(() => expect(createMutate).toHaveBeenCalledOnce());
    expect(createMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Bonus",
        type: "POINTS",
        pointsValue: 50,
        validFrom: "2024-01-01",
        validTo: "2024-12-31",
      }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("sends version and drops the immutable type on edit", async () => {
    updateMutate.mockResolvedValueOnce({});
    const reward: Reward = {
      id: "r1",
      refCode: "R-1",
      tenantId: "t1",
      name: "Gift",
      type: "VOUCHER",
      pointsValue: null,
      voucherValue: "$10",
      merchant: "Acme",
      validFrom: "2024-01-01T00:00:00Z",
      validTo: "2024-12-31T00:00:00Z",
      version: 3,
      createdAt: "",
      updatedAt: "",
    };
    const user = userEvent.setup();
    render(<RewardModal mode="edit" reward={reward} open onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => expect(updateMutate).toHaveBeenCalledOnce());
    const payload = updateMutate.mock.calls[0][0];
    expect(payload).toMatchObject({ id: "r1", version: 3 });
    expect(payload).not.toHaveProperty("type"); // type is immutable on edit
  });
});
