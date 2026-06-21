import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil, Trash2 } from "lucide-react";
import { RowActions } from "./row-actions";

describe("RowActions", () => {
  it("renders the action items when the menu opens", async () => {
    const user = userEvent.setup();
    render(
      <RowActions
        actions={[
          { label: "Edit", icon: Pencil, onSelect: vi.fn() },
          { label: "Delete", icon: Trash2, onSelect: vi.fn(), variant: "destructive" },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Open actions menu" }));
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument();
  });

  it("fires onSelect when an item is chosen", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<RowActions actions={[{ label: "Edit", onSelect }]} />);

    await user.click(screen.getByRole("button", { name: "Open actions menu" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("applies the destructive class to destructive items", async () => {
    const user = userEvent.setup();
    render(
      <RowActions actions={[{ label: "Delete", onSelect: vi.fn(), variant: "destructive" }]} />,
    );

    await user.click(screen.getByRole("button", { name: "Open actions menu" }));
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveClass("text-destructive");
  });

  it("uses a custom trigger aria-label", () => {
    render(
      <RowActions
        ariaLabel="Actions for jane@acme.io"
        actions={[{ label: "Edit", onSelect: vi.fn() }]}
      />,
    );
    expect(screen.getByRole("button", { name: "Actions for jane@acme.io" })).toBeInTheDocument();
  });

  it("renders nothing when there are no actions", () => {
    const { container } = render(<RowActions actions={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
