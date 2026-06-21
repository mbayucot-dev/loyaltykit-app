import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { ChatMessage, ChatThreadPage } from "@/types";
import { makeQueryClient, wrapperWith } from "@/test/query";

const get = vi.fn();
const post = vi.fn();
vi.mock("@/lib/api", () => ({
  api: { get: (...a: unknown[]) => get(...a), post: (...a: unknown[]) => post(...a) },
}));

import { useChatUsers, useUnread, useChatThread, useSendMessage } from "./use-chat";

const msg = (id: string, over: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  tenantId: "t1",
  senderId: "alice",
  recipientId: "me",
  body: id,
  readAt: null,
  createdAt: "2024-01-01T00:00:00Z",
  ...over,
});

beforeEach(() => vi.clearAllMocks());

describe("useChatUsers / useUnread", () => {
  it("fetches the teammate list", async () => {
    get.mockResolvedValueOnce({ data: [{ id: "u1" }] });
    const { result } = renderHook(() => useChatUsers(), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith("/chat/users");
  });

  it("fetches unread counts", async () => {
    get.mockResolvedValueOnce({ data: { total: 3, byUser: {} } });
    const { result } = renderHook(() => useUnread(), { wrapper: wrapperWith(makeQueryClient()) });
    await waitFor(() => expect(result.current.data?.total).toBe(3));
    expect(get).toHaveBeenCalledWith("/chat/unread");
  });
});

describe("useChatThread", () => {
  it("is disabled (no fetch) without a selected user", () => {
    renderHook(() => useChatThread(""), { wrapper: wrapperWith(makeQueryClient()) });
    expect(get).not.toHaveBeenCalled();
  });

  it("requests the first page without a cursor and paginates with the next cursor", async () => {
    const page1: ChatThreadPage = { messages: [msg("m3"), msg("m2")], nextCursor: "cursor-2" };
    const page2: ChatThreadPage = { messages: [msg("m1")], nextCursor: null };
    get.mockResolvedValueOnce({ data: page1 }).mockResolvedValueOnce({ data: page2 });

    const { result } = renderHook(() => useChatThread("alice"), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith("/chat/messages", { params: { withUserId: "alice" } });
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => {
      await result.current.fetchNextPage();
    });
    await waitFor(() => expect(result.current.hasNextPage).toBe(false));

    expect(get).toHaveBeenLastCalledWith("/chat/messages", {
      params: { withUserId: "alice", before: "cursor-2" },
    });
  });

  it("yields newest-first pages that flatten+reverse into oldest→newest", async () => {
    // The server returns newest-first; the UI flattens pages then reverses for display.
    const page1: ChatThreadPage = { messages: [msg("m3"), msg("m2")], nextCursor: "c" };
    const page2: ChatThreadPage = { messages: [msg("m1")], nextCursor: null };
    get.mockResolvedValueOnce({ data: page1 }).mockResolvedValueOnce({ data: page2 });

    const { result } = renderHook(() => useChatThread("alice"), {
      wrapper: wrapperWith(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
    await act(async () => {
      await result.current.fetchNextPage();
    });
    await waitFor(() => expect(result.current.hasNextPage).toBe(false));

    const flatReversed = result.current
      .data!.pages.flatMap((p) => p.messages)
      .slice()
      .reverse()
      .map((m) => m.id);
    expect(flatReversed).toEqual(["m1", "m2", "m3"]); // oldest → newest
  });
});

describe("useSendMessage", () => {
  it("posts the message and invalidates the recipient's thread on success", async () => {
    post.mockResolvedValueOnce({ data: msg("new") });
    const client = makeQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSendMessage(), { wrapper: wrapperWith(client) });

    await act(async () => {
      await result.current.mutateAsync({ recipientId: "bob", body: "hi" });
    });

    expect(post).toHaveBeenCalledWith("/chat/messages", { recipientId: "bob", body: "hi" });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["chat", "thread", "bob"] });
  });
});
