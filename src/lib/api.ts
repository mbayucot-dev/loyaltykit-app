import axios from "axios";
import { getSession, signOut } from "next-auth/react";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  // Bound every request so a hung/slow API surfaces as an error instead of pinning the client.
  timeout: 15_000,
});

// Attach JWT from NextAuth session on every request
api.interceptors.request.use(async (config) => {
  const session = await getSession();
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

// A rejected bearer token means the session is no longer valid — clear it and bounce to
// /login. Guarded so a 401 returned by the sign-out flow itself can't re-enter and loop.
let signingOut = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && !signingOut) {
      signingOut = true;
      void signOut({ callbackUrl: "/login" });
    }
    return Promise.reject(error);
  },
);
