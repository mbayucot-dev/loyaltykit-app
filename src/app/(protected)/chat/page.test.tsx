import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ChatMessage, ChatThreadPage, ChatUser } from "@/types";

vi.mock("next-auth/react", () => ({ useSession: () => ({ data: { user: { id: "me" } } }) }));

const users: ChatUser[] = [{ id: "alice", email: "alice@acme.io", name: "Alice", role: "MANAGER" }];

// Two newest-first pages; the page flattens + reverses for display.
const page1: ChatThreadPage = {
  messages: [
    {
      id: "m3",
      tenantId: "t1",
      senderId: "me",
      recipientId: "alice",
      body: "third",
      readAt: null,
      createdAt: "2024-01-01T03:00:00Z",
    },
    {
      id: "m2",
      tenantId: "t1",
      senderId: "alice",
      recipientId: "me",
      body: "second",
      readAt: null,
      createdAt: "2024-01-01T02:00:00Z",
    },
  ],
  nextCursor: null,
};

const sendMutate = vi.fn();
// Per-sender unread counts come from the useUnread TanStack query; tests set this per case.
let unreadData: { total: number; byUser: Record<string, number> } = { total: 0, byUser: {} };
vi.mock("@/hooks/chat/use-chat", () => ({
  useChatUsers: () => ({ data: users, isLoading: false }),
  useUnread: () => ({ data: unreadData }),
  useChatThread: () => ({
    data: { pages: [page1] },
    hasNextPage: false,
    isFetchingNextPage: false,
    isLoading: false,
    fetchNextPage: vi.fn(),
  }),
  useSendMessage: () => ({ mutateAsync: sendMutate, isPending: false }),
}));

import ChatPage from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  unreadData = { total: 0, byUser: {} };
});

describe("ChatPage", () => {
  it("prompts to pick a teammate before one is selected", () => {
    render(<ChatPage />);
    expect(screen.getByText(/select a teammate/i)).toBeInTheDocument();
  });

  it("renders the thread oldest → newest after selecting a teammate", async () => {
    const user = userEvent.setup();
    render(<ChatPage />);
    await user.click(screen.getByRole("button", { name: /alice/i }));

    const bubbles = screen.getAllByText(/second|third/);
    expect(bubbles.map((b) => b.textContent)).toEqual(["second", "third"]); // reversed into chronological order
  });

  it("marks the selected thread row with aria-current", async () => {
    const user = userEvent.setup();
    render(<ChatPage />);

    const row = screen.getByRole("button", { name: /alice/i });
    expect(row).not.toHaveAttribute("aria-current");

    await user.click(row);
    expect(row).toHaveAttribute("aria-current", "true");
  });

  it("renders the per-teammate unread badge from the useUnread query", () => {
    unreadData = { total: 4, byUser: { alice: 4 } };
    render(<ChatPage />);
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("sends a trimmed message to the active recipient", async () => {
    sendMutate.mockResolvedValueOnce({});
    const user = userEvent.setup();
    render(<ChatPage />);
    await user.click(screen.getByRole("button", { name: /alice/i }));

    await user.type(screen.getByLabelText(/message/i), "  hello  ");
    await user.click(screen.getByRole("button", { name: /send/i }));

    await waitFor(() =>
      expect(sendMutate).toHaveBeenCalledWith({ recipientId: "alice", body: "hello" }),
    );
  });
});
