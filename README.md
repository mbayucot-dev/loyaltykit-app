# 🎟️ loyaltykit-app

The web frontend for the **LoyaltyKit** multi-tenant loyalty & rewards platform —
a [Next.js](https://nextjs.org) (App Router) dashboard where tenant staff manage
members, rewards, and campaigns, and message members in real time. It talks to
[`loyaltykit-api`](../loyaltykit-api) and deploys to Vercel.

## Features

- **Authentication** via NextAuth, with an edge middleware gate that redirects unauthenticated requests to `/login`.
- **Multi-tenant** with tenant switching and platform-admin impersonation.
- **Role-based UI** — [CASL](https://casl.js.org) abilities mirror the API's permissions, so actions and routes are shown/hidden per the signed-in user's role.
- **Real-time chat** between staff and members over Socket.IO.
- **Loyalty management** — members, rewards, point transactions, and campaigns (with a guarded status state machine for create/edit/transition).
- **Data layer** with TanStack Query (server state/caching) and TanStack Table (sortable, paginated lists).
- **Forms** with react-hook-form + Zod validation sharing the API's contracts.
- **UI** built on shadcn/ui (Radix primitives + Tailwind CSS), with toast notifications (sonner) and route-level error boundaries.

## Quickstart

Requires Node.js 22+ and a running [`loyaltykit-api`](../loyaltykit-api) instance (default `http://localhost:4001`).

```bash
cp .env.example .env       # set NEXTAUTH_SECRET (≥ 32 chars) and point at the API
npm install
npm run dev                # http://localhost:4000
```

## Usage

Open [http://localhost:4000](http://localhost:4000) and log in at `/login` with one of the **local seed users** created by `prisma db seed` in development (e.g. `admin@acme.com` / `password123` — local dev only, not real credentials). From the dashboard you can manage members, rewards, and campaigns, and message members in real time.

## Testing

```bash
npm test                  # unit/component tests (Vitest + Testing Library)
npm run test:cov          # with coverage
npm run test:e2e          # end-to-end tests (Playwright)
```

## Configuration

| Variable | Purpose |
|---|---|
| `NEXTAUTH_URL` | Base URL of this app |
| `NEXTAUTH_SECRET` | NextAuth session encryption secret (≥ 32 chars) |
| `NEXT_PUBLIC_API_URL` | REST base URL of the API (e.g. `http://localhost:4001/api/v1`) |
| `NEXT_PUBLIC_WS_URL` | WebSocket origin for real-time chat (e.g. `http://localhost:4001`) |

## License

MIT — see [LICENSE](LICENSE).
