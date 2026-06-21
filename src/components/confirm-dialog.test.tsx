import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "./confirm-dialog";

describe("ConfirmDialog", () => {
  it("renders the title + description and fires onConfirm", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        title="Delete member?"
        description="Ann will be removed."
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog")).toHaveAccessibleDescription("Ann will be removed.");
    await user.click(screen.getByRole("button", { name: /delete/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("disables both buttons and shows a spinner while pending", () => {
    render(
      <ConfirmDialog open pending title="Delete member?" onConfirm={vi.fn()} onClose={vi.fn()} />,
    );

    const confirm = screen.getByRole("button", { name: /delete/i });
    expect(confirm).toBeDisabled();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeDisabled();
    expect(confirm.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("won't close on Escape while a delete is in flight", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog open pending title="Delete member?" onConfirm={vi.fn()} onClose={onClose} />,
    );

    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes on Escape when not pending", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<ConfirmDialog open title="Delete member?" onConfirm={vi.fn()} onClose={onClose} />);

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });
});
