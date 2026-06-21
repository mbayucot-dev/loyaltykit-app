import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const useSession = vi.fn();
vi.mock("next-auth/react", () => ({ useSession: () => useSession() }));

const stopMutate = vi.fn();
vi.mock("@/hooks/identity/use-identity", () => ({
  useStopImpersonation: () => ({ mutateAsync: stopMutate, isPending: false }),
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import { ImpersonationBanner } from "./impersonation-banner";

beforeEach(() => vi.clearAllMocks());

describe("ImpersonationBanner", () => {
  it("renders nothing when not impersonating", () => {
    useSession.mockReturnValue({ data: { user: { impersonating: false } } });
    const { container } = render(<ImpersonationBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows who you're viewing as and who is impersonating", () => {
    useSession.mockReturnValue({
      data: { user: { impersonating: true, email: "victim@acme.io", actorEmail: "admin@base.io" } },
    });
    render(<ImpersonationBanner />);
    expect(screen.getByText("victim@acme.io")).toBeInTheDocument();
    expect(screen.getByText(/admin@base.io is impersonating/i)).toBeInTheDocument();
  });

  it("stops impersonating when the Stop button is clicked", async () => {
    stopMutate.mockResolvedValueOnce({});
    useSession.mockReturnValue({
      data: { user: { impersonating: true, email: "victim@acme.io", actorEmail: null } },
    });
    render(<ImpersonationBanner />);
    await userEvent.click(screen.getByRole("button", { name: /stop/i }));
    await waitFor(() => expect(stopMutate).toHaveBeenCalledWith(undefined));
    expect(toastSuccess).toHaveBeenCalledWith("Stopped impersonating");
  });

  it("toasts an error when stopping fails", async () => {
    stopMutate.mockRejectedValueOnce({ response: { data: { message: "still active" } } });
    useSession.mockReturnValue({
      data: { user: { impersonating: true, email: "victim@acme.io", actorEmail: null } },
    });
    render(<ImpersonationBanner />);
    await userEvent.click(screen.getByRole("button", { name: /stop/i }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("still active"));
  });
});
