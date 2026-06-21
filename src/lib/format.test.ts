import { describe, it, expect } from "vitest";
import { formatDate, formatDateTime, formatTime, formatPoints } from "./format";

describe("formatDate", () => {
  it("formats an ISO date as 'MMM d, yyyy'", () => {
    expect(formatDate("2024-06-15")).toBe("Jun 15, 2024");
    expect(formatDate("2024-06-15T08:30:00.000Z")).toBe("Jun 15, 2024");
  });

  it("returns an em dash for empty or invalid input", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("")).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("formats an ISO datetime with the time component", () => {
    expect(formatDateTime("2024-06-15T15:04:00")).toBe("Jun 15, 2024, 3:04 PM");
  });

  it("returns an em dash for empty or invalid input", () => {
    expect(formatDateTime(null)).toBe("—");
    expect(formatDateTime("nope")).toBe("—");
  });
});

describe("formatTime", () => {
  it("formats an ISO datetime as time only", () => {
    expect(formatTime("2024-06-15T15:04:00")).toBe("3:04 PM");
  });

  it("returns an em dash for empty or invalid input", () => {
    expect(formatTime(null)).toBe("—");
    expect(formatTime("nope")).toBe("—");
  });
});

describe("formatPoints", () => {
  it("renders a thousands-separated points label", () => {
    expect(formatPoints(0)).toBe("0 pts");
    expect(formatPoints(1500)).toBe("1,500 pts");
  });
});
