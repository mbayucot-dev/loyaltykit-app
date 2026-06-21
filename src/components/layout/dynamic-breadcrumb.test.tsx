import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const usePathname = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => usePathname() }));

import { DynamicBreadcrumb } from "./dynamic-breadcrumb";

describe("DynamicBreadcrumb", () => {
  it("maps a known top-level segment to its label", () => {
    usePathname.mockReturnValue("/campaigns/123");
    render(<DynamicBreadcrumb />);
    expect(screen.getByText("Campaigns")).toBeInTheDocument();
  });

  it("falls back to Dashboard for the root / unknown segments", () => {
    usePathname.mockReturnValue("/");
    render(<DynamicBreadcrumb />);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });
});
