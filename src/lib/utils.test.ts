import { describe, it, expect } from "vitest";
import { cn, getApiErrorMessage } from "./utils";

describe("cn", () => {
  it("merges class names and dedupes conflicting tailwind utilities", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm", false && "hidden", "font-bold")).toBe("text-sm font-bold");
  });
});

describe("getApiErrorMessage", () => {
  it("reads the API `message` field", () => {
    const err = { response: { data: { message: "Boom" } } };
    expect(getApiErrorMessage(err, "fallback")).toBe("Boom");
  });

  it("falls back to `error` then to the provided fallback", () => {
    expect(getApiErrorMessage({ response: { data: { error: "Nope" } } }, "fb")).toBe("Nope");
    expect(getApiErrorMessage({ response: { data: {} } }, "fb")).toBe("fb");
    expect(getApiErrorMessage(new Error("x"), "fb")).toBe("fb");
    expect(getApiErrorMessage(null, "fb")).toBe("fb");
  });
});
