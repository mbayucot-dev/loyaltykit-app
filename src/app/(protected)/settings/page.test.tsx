import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const useSession = vi.fn();
vi.mock("next-auth/react", () => ({ useSession: () => useSession() }));

const updateMutate = vi.fn();
const useTenant = vi.fn();
vi.mock("@/hooks/tenant/use-tenant", () => ({
  useTenant: () => useTenant(),
  useUpdateTenant: () => ({ mutateAsync: updateMutate, isPending: false }),
}));
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => <img {...(props as object)} alt="logo" />,
}));

const toastSuccess = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => toastSuccess(...a), error: vi.fn() },
}));

import SettingsPage from "./page";

const tenant = { id: "t1", refCode: "T-1", name: "Acme Loyalty", slug: "acme", logoUrl: null };

beforeEach(() => {
  vi.clearAllMocks();
  useTenant.mockReturnValue({ data: tenant, isLoading: false });
});

describe("SettingsPage", () => {
  it("lets an admin edit and save the tenant identity", async () => {
    updateMutate.mockResolvedValueOnce({});
    useSession.mockReturnValue({ data: { user: { role: "ADMIN" } } });
    const user = userEvent.setup();
    render(<SettingsPage />);

    const name = screen.getByLabelText(/program name/i);
    expect(name).toHaveValue("Acme Loyalty");
    expect(name).not.toBeDisabled();
    await user.clear(name);
    await user.type(name, "Acme Rewards");
    await user.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() =>
      expect(updateMutate).toHaveBeenCalledWith({ name: "Acme Rewards", logoUrl: null }),
    );
    expect(toastSuccess).toHaveBeenCalledWith("Tenant updated");
  });

  it("locks the form and hides Save for a non-admin", () => {
    useSession.mockReturnValue({ data: { user: { role: "MANAGER" } } });
    render(<SettingsPage />);
    expect(screen.getByLabelText(/program name/i)).toBeDisabled();
    expect(screen.queryByRole("button", { name: /save/i })).not.toBeInTheDocument();
    expect(screen.getByText(/only admins can edit/i)).toBeInTheDocument();
  });
});
