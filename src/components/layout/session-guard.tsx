"use client";
import { useSessionGuard } from "@/hooks/use-session-guard";

/** Mounted once in the protected layout: forces re-login when a refresh-token rotation
 *  fails (session.error === "RefreshAccessTokenError"). Renders nothing. */
export function SessionGuard() {
  useSessionGuard();
  return null;
}
