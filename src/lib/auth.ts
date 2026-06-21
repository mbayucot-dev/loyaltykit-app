import NextAuth, { type NextAuthConfig } from "next-auth";
import type { JWT } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";
import axios from "axios";
import { authConfig } from "./auth.config";
import { validateProductionEnv } from "./env";

// Runs at server startup (this Node-runtime module is always loaded): fail fast on a
// placeholder secret or localhost URLs in production. No-op in dev/test.
validateProductionEnv();

// `act` is the RFC 8693 actor claim — present only while impersonating.
type AccessClaims = {
  sub?: string;
  email?: string;
  role?: string;
  tenantId?: string;
  isPlatformAdmin?: boolean;
  act?: { sub: string; email: string };
  exp?: number;
};

function decodeAccessToken(jwt: string): AccessClaims | null {
  try {
    const [, payload] = jwt.split(".");
    return JSON.parse(Buffer.from(payload, "base64").toString());
  } catch {
    return null;
  }
}

// Read a JWT's `exp` (seconds → ms); 0 if unreadable.
function accessTokenExpiry(jwt: string): number {
  const exp = decodeAccessToken(jwt)?.exp;
  return typeof exp === "number" ? exp * 1000 : 0;
}

export async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`, {
      refreshToken: token.refreshToken,
    });
    // The refresh token always belongs to the base user, so re-derive identity from the
    // rotated token's claims — a stale impersonated identity must not outlive it.
    const claims = decodeAccessToken(data.accessToken);
    return {
      ...token,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken, // rotated — old one is now revoked
      accessTokenExpires: accessTokenExpiry(data.accessToken),
      id: claims?.sub ?? token.id,
      email: claims?.email ?? token.email,
      role: claims?.role ?? token.role,
      tenantId: claims?.tenantId ?? token.tenantId,
      isPlatformAdmin: claims?.isPlatformAdmin ?? token.isPlatformAdmin,
      impersonating: Boolean(claims?.act),
      actorEmail: claims?.act?.email ?? null,
      error: undefined,
    };
  } catch {
    // Refresh failed (revoked/expired) — force re-login.
    return { ...token, error: "RefreshAccessTokenError" };
  }
}

// Full (Node-runtime) config: the edge-safe slice plus the axios-dependent Credentials
// provider + jwt/session callbacks, which can't live in the edge bundle.
export const authOptions: NextAuthConfig = {
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        try {
          const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
            email: credentials.email,
            password: credentials.password,
          });
          return { ...data.user, accessToken: data.accessToken, refreshToken: data.refreshToken };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      // Initial sign-in.
      if (user) {
        token.accessToken = (user as any).accessToken;
        token.refreshToken = (user as any).refreshToken;
        token.accessTokenExpires = accessTokenExpiry((user as any).accessToken);
        token.id = user.id as string;
        token.email = (user as any).email;
        token.name = (user as any).name ?? null;
        token.role = (user as any).role;
        token.tenantId = (user as any).tenantId;
        token.isPlatformAdmin = (user as any).isPlatformAdmin ?? false;
        token.impersonating = false;
        token.actorEmail = null;
        return token;
      }

      // Session update — tenant switch / impersonate / stop swaps the whole identity.
      // The refresh token is left untouched, so on expiry the session reverts to the base user.
      if (trigger === "update" && session?.accessToken) {
        token.accessToken = session.accessToken;
        token.accessTokenExpires = accessTokenExpiry(session.accessToken);
        const u = session.user ?? {};
        if (u.id) token.id = u.id;
        if (u.email) token.email = u.email;
        token.name = u.name ?? token.name;
        if (u.role) token.role = u.role;
        if (u.tenantId) token.tenantId = u.tenantId;
        token.isPlatformAdmin = u.isPlatformAdmin ?? token.isPlatformAdmin;
        token.impersonating = u.impersonating ?? false;
        token.actorEmail = u.actor?.email ?? null;
        return token;
      }

      // Still valid (60s leeway) — reuse it.
      if (token.accessTokenExpires && Date.now() < token.accessTokenExpires - 60_000) {
        return token;
      }

      // Access token expired — rotate via the refresh token.
      return refreshAccessToken(token);
    },
    session({ session, token }) {
      session.accessToken = token.accessToken as string;
      session.error = token.error as string | undefined;
      session.user.id = token.id as string;
      session.user.email = token.email as string;
      session.user.name = (token.name as string) ?? null;
      session.user.role = token.role as string;
      session.user.tenantId = token.tenantId as string;
      session.user.isPlatformAdmin = token.isPlatformAdmin as boolean;
      session.user.impersonating = token.impersonating as boolean;
      session.user.actorEmail = (token.actorEmail as string) ?? null;
      return session;
    },
  },
};

// Auth.js v5 entry point: `auth` replaces getServerSession.
export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);
