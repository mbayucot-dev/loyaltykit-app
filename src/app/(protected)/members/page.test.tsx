import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMongoAbility } from "@casl/ability";
import type { AppAbility } from "@/hooks/abilities/use-ability";

// Ability is swapped per test; data hook returns one editable/deletable member.
let ability: AppAbility;
vi.mock("@/hooks/abilities/use-ability", () => ({
  useAbility: () => ({ ability, role: "MANAGER", isLoading: false }),
}));
const useMembersSpy = vi.fn();
vi.mock("@/hooks/members/use-members", () => ({
  useMembers: (params: unknown) => {
    useMembersSpy(params);
    return {
      data: {
        data: [
          {
            id: "m1",
            refCode: "M-1",
            tenantId: "t1",
            email: "a@b.io",
            firstName: "Ann",
            lastName: "Lee",
            birthDate: "1990-06-01",
            birthMonth: 6,
            pointsBalance: 10,
            createdAt: "",
            updatedAt: "",
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      },
      isLoading: false,
      isError: false,
    };
  },
  useDeleteMember: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/components/members/member-modal", () => ({ MemberModal: () => null }));

import MembersPage from "./page";

beforeEach(() => vi.clearAllMocks());

describe("MembersPage RBAC gating", () => {
  it("shows New / Edit / Delete for a role that can manage Members", async () => {
    const user = userEvent.setup();
    ability = createMongoAbility([{ action: "manage", subject: "Member" }]);
    render(<MembersPage />);
    expect(screen.getByRole("button", { name: /new member/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Actions for a@b.io" }));
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument();
  });

  it("hides every mutating action for a read-only role", () => {
    ability = createMongoAbility([{ action: "read", subject: "Member" }]);
    render(<MembersPage />);
    expect(screen.queryByRole("button", { name: /new member/i })).not.toBeInTheDocument();
    // No update/delete grants → RowActions has no items, so no trigger renders.
    expect(screen.queryByRole("button", { name: /actions for/i })).not.toBeInTheDocument();
    // The data itself still renders — only the actions are gated.
    expect(screen.getByText("a@b.io")).toBeInTheDocument();
  });

  it("can show create while still hiding row actions (granular grants)", () => {
    ability = createMongoAbility([{ action: "create", subject: "Member" }]);
    render(<MembersPage />);
    expect(screen.getByRole("button", { name: /new member/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /actions for/i })).not.toBeInTheDocument();
  });
});

describe("MembersPage server-mode sorting", () => {
  it("maps a sortable header click to sort + dir on useMembers", async () => {
    const user = userEvent.setup();
    ability = createMongoAbility([{ action: "read", subject: "Member" }]);
    render(<MembersPage />);

    // First render asks for the unsorted list.
    expect(useMembersSpy).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, sort: undefined, dir: undefined }),
    );

    // Clicking the Email header toggles ascending sort, which the client forwards as sort/dir.
    await user.click(screen.getByRole("button", { name: /email/i }));
    expect(useMembersSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: "email", dir: "asc" }),
    );
  });
});
