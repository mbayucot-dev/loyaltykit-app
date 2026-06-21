import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { buildCsp } from "@/lib/csp";

// Edge proxy (Next 16 renamed the `middleware` convention to `proxy`). Two jobs per request:
//   1. Mint a CSP nonce and stamp the enforced policy on the request — Next then renders the
//      page dynamically (force-dynamic, see app/layout) and attaches the nonce to every
//      <script> it emits, so the baked HTML matches the header.
//   2. Gate the protected matcher: redirect unauthenticated requests to /login, exactly as
//      the `authorized` callback used to (replicated here so wrapping in auth() didn't change it).
const { auth } = NextAuth(authConfig);

// Routes that require a session. Mirrors the matcher below.
const PROTECTED = /^\/(members|rewards|campaigns|transactions|chat|staff|settings)(\/|$)/;

export default auth((req) => {
  const { pathname, search } = req.nextUrl;

  // Route protection: same behavior as the old `authorized` gate.
  if (!req.auth && PROTECTED.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?callbackUrl=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  // Pass the nonce + policy down to the render so Next stamps the nonce on its scripts.
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers } });
  // Enforce the same policy on the response the browser actually receives.
  res.headers.set("Content-Security-Policy", csp);
  return res;
});

export const config = {
  // Run on every HTML page route, skipping static assets, _next internals, and metadata
  // files (their nonce-less script handling is irrelevant). The negative lookahead keeps
  // the nonce flowing to pages while leaving asset requests untouched.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|txt|xml|webmanifest)$).*)",
  ],
};
