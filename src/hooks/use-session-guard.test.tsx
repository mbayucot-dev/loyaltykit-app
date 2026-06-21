import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

const useSession = vi.fn();
const signOut = vi.fn();
vi.mock("next-auth/react", () => ({
  useSession: () => useSession(),
  signOut: (...a: unknown[]) => signOut(...a),
}));

import { useSessionGuard } from "./use-session-guard";

describe("useSessionGuard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("forces re-login when the session carries a refresh error", () => {
    useSession.mockReturnValue({ data: { error: "RefreshAccessTokenError", user: { id: "u1" } } });
    renderHook(() => useSessionGuard());
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/login" });
  });

  it("does nothing for a healthy session", () => {
    useSession.mockReturnValue({ data: { user: { id: "u1" } } });
    renderHook(() => useSessionGuard());
    expect(signOut).not.toHaveBeenCalled();
  });

  it("does nothing when there is no session yet", () => {
    useSession.mockReturnValue({ data: null });
    renderHook(() => useSessionGuard());
    expect(signOut).not.toHaveBeenCalled();
  });
});
