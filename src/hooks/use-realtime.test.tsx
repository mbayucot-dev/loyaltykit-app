import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// --- mocks (declared before importing the hook) ---
const handlers: Record<string, (...args: unknown[]) => void> = {};
const disconnect = vi.fn();
const socket = {
  on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
    handlers[event] = cb;
  }),
  disconnect,
};
const io = vi.fn((..._args: unknown[]) => socket);
vi.mock("socket.io-client", () => ({ io: (...a: unknown[]) => io(...a) }));

const useSession = vi.fn();
vi.mock("next-auth/react", () => ({ useSession: () => useSession() }));

const toastSuccess = vi.fn();
vi.mock("sonner", () => ({ toast: { success: (...a: unknown[]) => toastSuccess(...a) } }));

import { useRealtime } from "./use-realtime";

function setup(userId: string | null = "me") {
  useSession.mockReturnValue({
    data: userId ? { user: { id: userId }, accessToken: "tok" } : null,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(() => useRealtime(), { wrapper });
  return { spy, ...view };
}

describe("useRealtime", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const k of Object.keys(handlers)) delete handlers[k];
  });

  it("does not open a socket until the user id is known", () => {
    setup(null);
    expect(io).not.toHaveBeenCalled();
  });

  it("opens a tenant-scoped socket and registers both event handlers", () => {
    setup();
    expect(io).toHaveBeenCalledOnce();
    expect(socket.on).toHaveBeenCalledWith("reward:issued", expect.any(Function));
    expect(socket.on).toHaveBeenCalledWith("chat:message", expect.any(Function));
  });

  it("invalidates transactions + members and toasts on reward:issued", () => {
    const { spy } = setup();
    handlers["reward:issued"]();
    const keys = spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);
    expect(keys).toContainEqual(["transactions"]);
    expect(keys).toContainEqual(["members"]);
    expect(toastSuccess).toHaveBeenCalledOnce();
  });

  it("invalidates the right thread for an incoming chat message (other = sender)", () => {
    const { spy } = setup("me");
    handlers["chat:message"]({ senderId: "alice", recipientId: "me", body: "hi" });
    const keys = spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);
    expect(keys).toContainEqual(["chat", "thread", "alice"]);
    expect(keys).toContainEqual(["chat", "unread"]); // refreshes the badge snapshot
  });

  it("invalidates the recipient thread for an outgoing chat message (other = recipient)", () => {
    const { spy } = setup("me");
    handlers["chat:message"]({ senderId: "me", recipientId: "bob", body: "yo" });
    const keys = spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);
    expect(keys).toContainEqual(["chat", "thread", "bob"]);
  });

  it("passes the live token to the socket via the auth callback", () => {
    setup();
    const opts = io.mock.calls[0][1] as unknown as { auth: (cb: (arg: unknown) => void) => void };
    const cb = vi.fn();
    opts.auth(cb);
    expect(cb).toHaveBeenCalledWith({ token: "tok" });
  });

  it("disconnects on unmount", () => {
    const { unmount } = setup();
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
