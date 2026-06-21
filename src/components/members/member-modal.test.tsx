import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Member } from "@/types";

// The real DatePicker is a Radix popover calendar (a coverage-excluded ui/ primitive exercised
// by Playwright); driving its month-paging in jsdom is slow and timeout-flaky under full-suite
// load. Mock it as a native <input type="date"> so FormControl's id/aria still land on it and
// getByLabelText keeps working; a single fireEvent.change sets the ISO value the form reads.
vi.mock("@/components/ui/date-picker", () => ({
  DatePicker: ({ value, onChange, ...props }: { value: string; onChange: (v: string) => void }) => (
    <input type="date" value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
  ),
}));

const BIRTH_DATE = "1990-06-15";

const createMutate = vi.fn();
const updateMutate = vi.fn();
// Tests flip this to exercise the saving/pending UI (disabled buttons, close guard).
let createPending = false;
vi.mock("@/hooks/members/use-members", () => ({
  useCreateMember: () => ({ mutateAsync: createMutate, isPending: createPending }),
  useUpdateMember: () => ({ mutateAsync: updateMutate, isPending: false }),
}));
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import { MemberModal } from "./member-modal";

beforeEach(() => {
  vi.clearAllMocks();
  createPending = false;
});

describe("MemberModal", () => {
  it("blocks submit and surfaces validation errors for an empty form", async () => {
    const user = userEvent.setup();
    render(<MemberModal mode="create" open onClose={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /^create$/i }));

    expect(await screen.findByText(/valid email required/i)).toBeInTheDocument();
    expect(screen.getByText(/birth date is required/i)).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("creates a member with the entered values", async () => {
    createMutate.mockResolvedValueOnce({});
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<MemberModal mode="create" open onClose={onClose} />);

    await user.type(screen.getByLabelText(/email/i), "ann@acme.io");
    await user.type(screen.getByLabelText(/first name/i), "Ann");
    fireEvent.change(screen.getByLabelText(/birth date/i), { target: { value: BIRTH_DATE } });
    await user.click(screen.getByRole("button", { name: /^create$/i }));

    await waitFor(() => expect(createMutate).toHaveBeenCalledOnce());
    expect(createMutate).toHaveBeenCalledWith(
      expect.objectContaining({ email: "ann@acme.io", firstName: "Ann", birthDate: BIRTH_DATE }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("edits an existing member, sending its id", async () => {
    updateMutate.mockResolvedValueOnce({});
    const member: Member = {
      id: "m1",
      refCode: "M-1",
      tenantId: "t1",
      email: "old@acme.io",
      firstName: "Old",
      lastName: "Name",
      birthDate: "1985-03-20T00:00:00Z",
      birthMonth: 3,
      pointsBalance: 0,
      createdAt: "",
      updatedAt: "",
    };
    const user = userEvent.setup();
    render(<MemberModal mode="edit" member={member} open onClose={vi.fn()} />);

    expect(screen.getByLabelText(/email/i)).toHaveValue("old@acme.io");
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => expect(updateMutate).toHaveBeenCalledOnce());
    expect(updateMutate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "m1", email: "old@acme.io" }),
    );
  });

  it("gives the dialog an accessible description", () => {
    render(<MemberModal mode="create" open onClose={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(/loyalty audience/i);
  });

  it("won't close on Escape or Cancel while a save is in flight", async () => {
    createPending = true;
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<MemberModal mode="create" open onClose={onClose} />);

    // Cancel is disabled mid-save.
    expect(screen.getByRole("button", { name: /cancel/i })).toBeDisabled();

    // Escape is swallowed while pending — the dialog stays open.
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the modal open and toasts on a failed save", async () => {
    createMutate.mockRejectedValueOnce({ response: { data: { message: "Dupe email" } } });
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<MemberModal mode="create" open onClose={onClose} />);

    await user.type(screen.getByLabelText(/email/i), "ann@acme.io");
    fireEvent.change(screen.getByLabelText(/birth date/i), { target: { value: BIRTH_DATE } });
    await user.click(screen.getByRole("button", { name: /^create$/i }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Dupe email"));
    expect(onClose).not.toHaveBeenCalled();
  });
});
