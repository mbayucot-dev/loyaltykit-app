"use client";
import { useEffect } from "react";
import { useSession, signOut } from "next-auth/react";

// The jwt callback sets `error: "RefreshAccessTokenError"` on a dead refresh token, but the
// session stays mounted with a bearer token the API rejects. Force a clean re-login on it.
export function useSessionGuard() {
  const { data: session } = useSession();
  useEffect(() => {
    if (session?.error === "RefreshAccessTokenError") {
      void signOut({ callbackUrl: "/login" });
    }
  }, [session?.error]);
}
