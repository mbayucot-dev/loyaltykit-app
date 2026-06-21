import type { NextAuthConfig } from "next-auth";

// Edge-safe slice of the Auth.js config (authorized gate + JWT strategy + sign-in page),
// free of Node-only deps so it runs in the edge bundle. auth.ts spreads it and adds the
// Credentials provider + jwt/session callbacks.
export const authConfig = {
  // Self-hosted (non-Vercel): trust the proxied Host header. Without this, Auth.js v5
  // rejects sign-in/session requests with UntrustedHost in production.
  trustHost: true,
  callbacks: {
    // Middleware runs this to decide who reaches the protected matcher.
    authorized({ auth }) {
      return Boolean(auth);
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [], // filled in by auth.ts; required here for the type
} satisfies NextAuthConfig;
