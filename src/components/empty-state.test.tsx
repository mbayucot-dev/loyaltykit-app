import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("renders the message", () => {
    render(<EmptyState message="No results." />);
    expect(screen.getByText("No results.")).toBeInTheDocument();
  });

  it("renders an optional title", () => {
    render(<EmptyState title="Nothing here" message="No results." />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("renders an optional icon", () => {
    render(<EmptyState message="No results." icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("renders an optional action slot", () => {
    render(<EmptyState message="No results." action={<button>New thing</button>} />);
    expect(screen.getByRole("button", { name: "New thing" })).toBeInTheDocument();
  });

  it("does not render title/icon/action when not provided", () => {
    render(<EmptyState message="No results." />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
