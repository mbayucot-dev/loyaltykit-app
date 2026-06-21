// Server-only env guardrails. In production a placeholder NEXTAUTH_SECRET or a localhost
// URL means the deploy is misconfigured (tokens signed with a known secret, callbacks
// pointing at the dev box) — fail fast at startup rather than ship a broken/insecure app.
// Dev/test keep the placeholder defaults from .env, so this is a no-op there.

// The "change-me…" default shipped in .env / .env.example — never valid in production.
const PLACEHOLDER_SECRET = "change-me-min-32-chars-in-production";

function isLocalhost(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

// Throws when a production env is misconfigured; returns silently otherwise. Pure on its
// inputs so it can be unit-tested without mutating process.env.
export function validateProductionEnv(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== "production") return;
  // `next build` collects page data under NODE_ENV=production but with the dev .env defaults
  // and no deploy URLs yet — that's not a running server, so skip the runtime guard here.
  if (env.NEXT_PHASE === "phase-production-build") return;
  // e2e runs the production build against localhost on purpose; the harness sets E2E=true.
  // Real deploys never set it, so the guard below still protects production.
  if (env.E2E === "true") return;

  const errors: string[] = [];
  const secret = env.NEXTAUTH_SECRET;

  if (!secret || secret === PLACEHOLDER_SECRET) {
    errors.push("NEXTAUTH_SECRET is missing or still set to the placeholder value");
  }
  if (isLocalhost(env.NEXTAUTH_URL)) {
    errors.push(`NEXTAUTH_URL must not point at localhost (got "${env.NEXTAUTH_URL}")`);
  }
  if (isLocalhost(env.NEXT_PUBLIC_API_URL)) {
    errors.push(
      `NEXT_PUBLIC_API_URL must not point at localhost (got "${env.NEXT_PUBLIC_API_URL}")`,
    );
  }

  if (errors.length > 0) {
    throw new Error(`Invalid production environment:\n- ${errors.join("\n- ")}`);
  }
}
