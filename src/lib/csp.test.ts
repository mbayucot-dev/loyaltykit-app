import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCsp } from "./csp";

afterEach(() => vi.unstubAllEnvs());

function directive(csp: string, name: string): string {
  return csp.split("; ").find((d) => d.startsWith(name))!;
}

describe("buildCsp", () => {
  it("puts the nonce on script-src and drops unsafe-inline/unsafe-eval there", () => {
    const scriptSrc = directive(buildCsp("abc123"), "script-src");
    expect(scriptSrc).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(scriptSrc).not.toContain("unsafe-eval");
  });

  it("locks down the sensitive directives", () => {
    const csp = buildCsp("n");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
  });

  it("allowlists the configured API and WS origins in connect-src", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:4001/api/v1");
    vi.stubEnv("NEXT_PUBLIC_WS_URL", "http://localhost:4001");
    expect(directive(buildCsp("n"), "connect-src")).toBe(
      "connect-src 'self' http://localhost:4001 ws://localhost:4001",
    );
  });

  it("falls back to self-only connect-src for unset/invalid origins", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", ""); // empty → early null
    vi.stubEnv("NEXT_PUBLIC_WS_URL", "not-a-url"); // unparseable → caught → null
    expect(directive(buildCsp("n"), "connect-src")).toBe("connect-src 'self'");
  });
});
