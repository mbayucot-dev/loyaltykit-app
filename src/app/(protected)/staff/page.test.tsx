import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMongoAbility } from "@casl/ability";
import type { AppAbility } from "@/hooks/abilities/use-ability";
import type { PermissionCatalog, StaffUser } from "@/types";

// Ability + staff query state are swapped per test; the set-grants mutate is asserted on.
let ability: AppAbility;
let staffQuery: { data?: StaffUser[]; isLoading: boolean; isError: boolean };
let catalogData: PermissionCatalog | undefined;
const setGrantsMutate = vi.fn();

vi.mock("@/hooks/abilities/use-ability", () => ({
  useAbility: () => ({ ability, role: "ADMIN", isLoading: false }),
}));
vi.mock("@/hooks/staff/use-staff", () => ({
  useStaff: () => staffQuery,
  useStaffCatalog: () => ({ data: catalogData }),
  useUpdateRole: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useSetGrants: () => ({ mutateAsync: setGrantsMutate, isPending: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import StaffPage from "./page";

const catalog: PermissionCatalog = {
  subjects: ["Member"],
  actions: ["create", "delete"],
  roles: ["ADMIN", "MANAGER", "MEMBER"],
};
const user: StaffUser = {
  id: "u1",
  email: "ann@acme.io",
  name: "Ann",
  role: "MANAGER",
  isPlatformAdmin: false,
  permissionGrants: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  ability = createMongoAbility([{ action: "manage", subject: "User" }]);
  staffQuery = { data: [user], isLoading: false, isError: false };
  catalogData = catalog;
});

describe("StaffPage permission dialog", () => {
  it("opens the dialog from the row menu and saves grants, then closes", async () => {
    setGrantsMutate.mockResolvedValueOnce({});
    const u = userEvent.setup();
    render(<StaffPage />);

    // 3-dot menu → "Edit permissions" opens the dialog with the matrix inside.
    await u.click(screen.getByRole("button", { name: /actions for ann@acme.io/i }));
    await u.click(await screen.findByRole("menuitem", { name: /edit permissions/i }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("create Member")).toBeInTheDocument();

    await u.click(within(dialog).getByRole("button", { name: /save overrides/i }));

    await waitFor(() => expect(setGrantsMutate).toHaveBeenCalledWith({ id: "u1", grants: [] }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("renders the loading state while staff is fetching", () => {
    staffQuery = { data: undefined, isLoading: true, isError: false };
    render(<StaffPage />);
    expect(screen.getByText(/loading staff/i)).toBeInTheDocument();
  });

  it("renders the error state when the staff query fails", () => {
    staffQuery = { data: undefined, isLoading: false, isError: true };
    render(<StaffPage />);
    expect(screen.getByRole("alert")).toHaveTextContent(/failed to load staff/i);
  });
});
