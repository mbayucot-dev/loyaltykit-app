import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("renders the title as a heading", () => {
    render(<PageHeader title="Rewards" />);
    expect(screen.getByRole("heading", { name: "Rewards" })).toBeInTheDocument();
  });

  it("renders an optional description", () => {
    render(<PageHeader title="Rewards" description="Vouchers and points" />);
    expect(screen.getByText("Vouchers and points")).toBeInTheDocument();
  });

  it("renders an optional actions slot", () => {
    render(<PageHeader title="Rewards" actions={<button>New Reward</button>} />);
    expect(screen.getByRole("button", { name: "New Reward" })).toBeInTheDocument();
  });

  it("omits the description paragraph when not provided", () => {
    const { container } = render(<PageHeader title="Rewards" />);
    expect(container.querySelector("p")).toBeNull();
  });
});
