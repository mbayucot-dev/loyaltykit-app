// Edge-safe CSP builder (no Node-only APIs) — runs in the middleware/proxy bundle.
// The proxy mints a per-request nonce and calls buildCsp(nonce) to produce the enforced
// policy, setting it on both the request (so Next stamps the nonce on its <script> tags)
// and the response.

// Derive the bare origin (scheme://host:port) of a URL, dropping any path. Used to build
// CSP allowlists from the public API/WS URLs without baking in their path segments.
function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

// Turn an http(s) origin into its ws(s) equivalent so the socket.io connection isn't blocked.
function wsOriginOf(url: string | undefined): string | null {
  const origin = originOf(url);
  return origin ? origin.replace(/^http/, "ws") : null;
}

// connect-src list from the public env. Same-origin always allowed; the API origin (axios)
// and WS origin (socket.io) are added when configured.
function connectSrc(): string {
  const apiOrigin = originOf(process.env.NEXT_PUBLIC_API_URL);
  const wsOrigin = wsOriginOf(process.env.NEXT_PUBLIC_WS_URL);
  return ["'self'", apiOrigin, wsOrigin].filter(Boolean).join(" ");
}

// Build the enforced CSP. 'strict-dynamic' lets nonce-trusted scripts load their own
// dependencies (Next's chunk loader); the nonce drops the need for 'unsafe-inline'/'unsafe-eval'.
export function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc()}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
}
