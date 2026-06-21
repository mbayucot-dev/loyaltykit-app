"use client";
import { useRealtime } from "@/hooks/use-realtime";

/** Mounted once at the layout level: a single socket for reward + chat realtime, so the
 *  unread badge and live updates stay current on every page. Renders nothing. */
export function ChatRealtime() {
  useRealtime();
  return null;
}
