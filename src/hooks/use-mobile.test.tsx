import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useIsMobile } from "./use-mobile";

// jsdom has no matchMedia; provide a controllable stub that tracks the change listener.
let listener: (() => void) | null = null;
function setWidth(w: number) {
  Object.defineProperty(window, "innerWidth", { value: w, configurable: true, writable: true });
}

beforeEach(() => {
  listener = null;
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: (_e: string, cb: () => void) => {
      listener = cb;
    },
    removeEventListener: vi.fn(),
  })) as never;
});
afterEach(() => vi.restoreAllMocks());

describe("useIsMobile", () => {
  it("is true below the 768px breakpoint", () => {
    setWidth(500);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it("is false at/above the breakpoint", () => {
    setWidth(1024);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
  });

  it("reacts when the media query fires on resize", () => {
    setWidth(1024);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);

    act(() => {
      setWidth(400);
      listener?.();
    });
    expect(result.current).toBe(true);
  });
});
