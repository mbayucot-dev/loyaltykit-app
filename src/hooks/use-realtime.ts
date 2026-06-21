"use client";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { transactionQueries } from "./transactions/use-transactions";
import { memberQueries } from "./members/use-members";
import type { ChatMessage } from "@/types";

// Single tenant-scoped socket for all realtime (reward issuance + chat), mounted once at the
// layout. The token is read via an auth callback so a JWT refresh doesn't tear down the connection.
export function useRealtime() {
  const qc = useQueryClient();
  const { data: session } = useSession();
  const me = session?.user?.id;

  // Latest token kept in a ref (written in an effect, not during render, per the refs rule)
  // so a refresh doesn't re-run the socket effect.
  const tokenRef = useRef(session?.accessToken);
  useEffect(() => {
    tokenRef.current = session?.accessToken;
  }, [session?.accessToken]);

  useEffect(() => {
    if (!me) return;
    const socket = io(`${process.env.NEXT_PUBLIC_WS_URL}/events`, {
      auth: (cb) => cb({ token: tokenRef.current }),
      transports: ["websocket"],
    });

    socket.on("reward:issued", () => {
      qc.invalidateQueries(transactionQueries.all());
      qc.invalidateQueries(memberQueries.all());
      toast.success("A reward was issued");
    });

    socket.on("chat:message", (m: ChatMessage) => {
      const other = m.senderId === me ? m.recipientId : m.senderId;
      qc.invalidateQueries({ queryKey: ["chat", "thread", other] });
      // Refresh the authoritative unread snapshot that drives the badges.
      qc.invalidateQueries({ queryKey: ["chat", "unread"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [me, qc]);
}

// Back-compat no-op: realtime is now global via useRealtime in the protected layout.
export function useRealtimeRewards() {
  /* handled globally by useRealtime() */
}
