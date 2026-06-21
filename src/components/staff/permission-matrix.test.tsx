import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { PermissionCatalog, PermissionGrant } from "@/types";

import { PermissionMatrix } from "./permission-matrix";

const catalog: PermissionCatalog = {
  subjects: ["Member", "Reward"],
  actions: ["create", "delete"],
  roles: ["ADMIN", "MANAGER", "MEMBER"],
};

function renderMatrix(grants: PermissionGrant[] = []) {
  const onSave = vi.fn();
  render(<PermissionMatrix catalog={catalog} grants={grants} onSave={onSave} />);
  return onSave;
}

beforeEach(() => vi.clearAllMocks());

describe("PermissionMatrix", () => {
  it("emits nothing when every cell inherits the role default", async () => {
    const onSave = renderMatrix();
    await userEvent.click(screen.getByRole("button", { name: /save overrides/i }));
    expect(onSave).toHaveBeenCalledWith([]); // INHERIT cells are dropped
  });

  it("round-trips the existing grants back out unchanged", async () => {
    const grants: PermissionGrant[] = [{ subject: "Member", action: "delete", effect: "DENY" }];
    const onSave = renderMatrix(grants);
    await userEvent.click(screen.getByRole("button", { name: /save overrides/i }));
    expect(onSave).toHaveBeenCalledWith([{ subject: "Member", action: "delete", effect: "DENY" }]);
  });

  it("captures an explicit ALLOW override chosen in the matrix", async () => {
    const onSave = renderMatrix();
    const user = userEvent.setup();
    // Each cell exposes an aria-labelled trigger "<action> <subject>".
    await user.click(screen.getByLabelText("create Reward"));
    await user.click(screen.getByRole("option", { name: "Allow" }));
    await user.click(screen.getByRole("button", { name: /save overrides/i }));
    expect(onSave).toHaveBeenCalledWith([{ subject: "Reward", action: "create", effect: "ALLOW" }]);
  });
});
