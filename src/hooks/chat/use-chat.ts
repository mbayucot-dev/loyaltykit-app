"use client";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ChatMessage, ChatThreadPage, ChatUnread, ChatUser } from "@/types";

export function useChatUsers() {
  return useQuery({
    queryKey: ["chat", "users"],
    queryFn: () => api.get<ChatUser[]>("/chat/users").then((r) => r.data),
  });
}

/** Unread counts (total + per-sender) for badges. */
export function useUnread() {
  return useQuery({
    queryKey: ["chat", "unread"],
    queryFn: () => api.get<ChatUnread>("/chat/unread").then((r) => r.data),
    staleTime: 10_000,
  });
}

/** Cursor-paginated thread. Pages are newest-first; flatten + reverse for display. */
export function useChatThread(withUserId: string) {
  return useInfiniteQuery({
    queryKey: ["chat", "thread", withUserId],
    queryFn: ({ pageParam }) =>
      api
        .get<ChatThreadPage>("/chat/messages", {
          params: { withUserId, ...(pageParam ? { before: pageParam } : {}) },
        })
        .then((r) => r.data),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!withUserId,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { recipientId: string; body: string }) =>
      api.post<ChatMessage>("/chat/messages", input).then((r) => r.data),
    onSuccess: (_m, input) =>
      qc.invalidateQueries({ queryKey: ["chat", "thread", input.recipientId] }),
  });
}
