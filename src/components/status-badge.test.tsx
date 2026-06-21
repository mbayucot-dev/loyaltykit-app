import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("maps known statuses to their variant classes", () => {
    // ACTIVE/ISSUED → default (primary); ENDED/FAILED → destructive.
    const { rerender } = render(<StatusBadge status="ACTIVE" />);
    expect(screen.getByText("ACTIVE")).toHaveClass("bg-primary");

    rerender(<StatusBadge status="PAUSED" />);
    expect(screen.getByText("PAUSED")).toHaveClass("bg-secondary");

    rerender(<StatusBadge status="DRAFT" />);
    expect(screen.getByText("DRAFT")).toHaveClass("text-foreground");

    rerender(<StatusBadge status="ENDED" />);
    expect(screen.getByText("ENDED")).toHaveClass("bg-destructive");

    rerender(<StatusBadge status="FAILED" />);
    expect(screen.getByText("FAILED")).toHaveClass("bg-destructive");
  });

  it("falls back to the secondary variant for unknown statuses", () => {
    render(<StatusBadge status="MYSTERY" />);
    expect(screen.getByText("MYSTERY")).toHaveClass("bg-secondary");
  });

  it("renders a human label when provided", () => {
    render(<StatusBadge status="ACTIVE" label="Active" />);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });
});
