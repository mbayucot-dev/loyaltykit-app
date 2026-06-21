import { describe, it, expect } from "vitest";
import { validateProductionEnv } from "./env";

const PLACEHOLDER = "change-me-min-32-chars-in-production";

// Production env that passes every check; tests clone + override individual keys.
function goodProdEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "production",
    NEXTAUTH_SECRET: "a-real-32-char-minimum-production-secret",
    NEXTAUTH_URL: "https://app.loyaltykit.io",
    NEXT_PUBLIC_API_URL: "https://api.loyaltykit.io/api/v1",
  } as NodeJS.ProcessEnv;
}

describe("validateProductionEnv", () => {
  it("passes with real production values", () => {
    expect(() => validateProductionEnv(goodProdEnv())).not.toThrow();
  });

  it("throws when the secret is the placeholder in production", () => {
    expect(() => validateProductionEnv({ ...goodProdEnv(), NEXTAUTH_SECRET: PLACEHOLDER })).toThrow(
      /NEXTAUTH_SECRET/,
    );
  });

  it("throws when the secret is missing in production", () => {
    expect(() => validateProductionEnv({ ...goodProdEnv(), NEXTAUTH_SECRET: undefined })).toThrow(
      /NEXTAUTH_SECRET/,
    );
  });

  it("throws when NEXTAUTH_URL is localhost in production", () => {
    expect(() =>
      validateProductionEnv({ ...goodProdEnv(), NEXTAUTH_URL: "http://localhost:4000" }),
    ).toThrow(/NEXTAUTH_URL/);
  });

  it("throws when NEXT_PUBLIC_API_URL is localhost in production", () => {
    expect(() =>
      validateProductionEnv({
        ...goodProdEnv(),
        NEXT_PUBLIC_API_URL: "http://127.0.0.1:4001/api/v1",
      }),
    ).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it("reports every problem at once", () => {
    expect(() =>
      validateProductionEnv({
        NODE_ENV: "production",
        NEXTAUTH_SECRET: PLACEHOLDER,
        NEXTAUTH_URL: "http://localhost:4000",
        NEXT_PUBLIC_API_URL: "http://localhost:4001/api/v1",
      } as NodeJS.ProcessEnv),
    ).toThrow(/NEXTAUTH_SECRET[\s\S]*NEXTAUTH_URL[\s\S]*NEXT_PUBLIC_API_URL/);
  });

  it("is a no-op in development even with placeholder defaults", () => {
    expect(() =>
      validateProductionEnv({
        NODE_ENV: "development",
        NEXTAUTH_SECRET: PLACEHOLDER,
        NEXTAUTH_URL: "http://localhost:4000",
        NEXT_PUBLIC_API_URL: "http://localhost:4001/api/v1",
      } as NodeJS.ProcessEnv),
    ).not.toThrow();
  });

  it("is a no-op during `next build` page-data collection (build phase, dev defaults)", () => {
    expect(() =>
      validateProductionEnv({
        NODE_ENV: "production",
        NEXT_PHASE: "phase-production-build",
        NEXTAUTH_SECRET: PLACEHOLDER,
        NEXTAUTH_URL: "http://localhost:4000",
        NEXT_PUBLIC_API_URL: "http://localhost:4001/api/v1",
      } as NodeJS.ProcessEnv),
    ).not.toThrow();
  });

  it("is a no-op when E2E=true (e2e runs the prod build against localhost on purpose)", () => {
    expect(() =>
      validateProductionEnv({
        NODE_ENV: "production",
        E2E: "true",
        NEXTAUTH_SECRET: PLACEHOLDER,
        NEXTAUTH_URL: "http://localhost:4000",
        NEXT_PUBLIC_API_URL: "http://localhost:4001/api/v1",
      } as NodeJS.ProcessEnv),
    ).not.toThrow();
  });

  it("is a no-op in test", () => {
    expect(() =>
      validateProductionEnv({ ...goodProdEnv(), NODE_ENV: "test", NEXTAUTH_SECRET: PLACEHOLDER }),
    ).not.toThrow();
  });
});
