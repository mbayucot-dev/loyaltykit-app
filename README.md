# loyaltykit-app

The web frontend for the **LoyaltyKit** multi-tenant loyalty and rewards
platform. It is a [Next.js](https://nextjs.org) App Router dashboard where
tenant staff manage members, rewards, campaigns, and real-time chat. It talks to
[`loyaltykit-api`](../loyaltykit-api).

## Features

- **Authentication** with NextAuth and an edge middleware gate that redirects unauthenticated requests to `/login`.
- **Multi-tenant** with tenant switching and platform-admin impersonation.
- **Role-based UI** with [CASL](https://casl.js.org) abilities that mirror the API permissions, so actions and routes follow the signed-in user's role.
- **Real-time chat** between staff and members over Socket.IO.
- **Loyalty management** for members, rewards, point transactions, and campaigns, with a guarded status state machine for create/edit/transition.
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

Open [http://localhost:4000](http://localhost:4000) and log in at `/login` with one of the **local seed users** created by `prisma db seed` in development. For example, `admin@acme.com` / `password123` is local dev only, not a real credential. From the dashboard you can manage members, rewards, campaigns, and real-time chat.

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

MIT. See [LICENSE](LICENSE).
