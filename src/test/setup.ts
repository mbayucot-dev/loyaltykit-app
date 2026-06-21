import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// Fail tests on unexpected console.error (React "uncontrolled→controlled", act(), key, and
// invalid-prop warnings) so regressions surface instead of scrolling past. Scoped to error
// (not warn) to avoid cascading benign Radix/jsdom noise. Genuinely-expected errors are
// allowlisted by substring; the ErrorBoundary test rethrows on purpose and logs its own line.
const ALLOWED_CONSOLE_ERRORS = [
  "ErrorBoundary caught:", // error-boundary.test.tsx exercises an intentional throw
];
const realConsoleError = console.error;
let consoleErrors: unknown[][] = [];

beforeEach(() => {
  consoleErrors = [];
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const msg = String(args[0] ?? "");
    if (!ALLOWED_CONSOLE_ERRORS.some((allowed) => msg.includes(allowed))) consoleErrors.push(args);
    realConsoleError(...args);
  });
});

afterEach(() => {
  cleanup();
  const captured = consoleErrors;
  consoleErrors = [];
  vi.restoreAllMocks();
  expect(captured, captured.map((a) => String(a[0])).join("\n")).toHaveLength(0);
});

// jsdom lacks the pointer-capture / scroll APIs that Radix primitives (Select, Dropdown,
// Dialog) call during interaction. Stub them so component tests can drive those widgets.
if (typeof Element !== "undefined") {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
}
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }) as unknown as MediaQueryList;
}
