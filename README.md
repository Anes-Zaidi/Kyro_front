# Kyro Web App

Next.js frontend for Kyro. Uses Supabase for authentication only; all app data flows through the Express backend API.

Default URL: [http://localhost:3000](http://localhost:3000)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Production server |

## Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Landing + demo chat |
| `/login`, `/signup` | `app/login`, `app/signup` | Auth |
| `/onboarding` | `app/onboarding` | First-run profile setup |
| `/today` | `app/today/page.tsx` | Today tabs: chat, brain dump, journal |
| `/calendar` | `app/calendar/page.tsx` | Week calendar + Google sync |
| `/goals` | `app/goals/page.tsx` | Goals and milestones |
| `/tasks` | `app/tasks/page.tsx` | Task list |
| `/me` | `app/me/page.tsx` | Profile overview |
| `/settings` | `app/settings/page.tsx` | Timezone, planning, billing, integrations |
| `/pricing` | `app/pricing/page.tsx` | Public pricing |

Auth middleware: [`middleware.ts`](middleware.ts) → [`lib/supabase/middleware.ts`](lib/supabase/middleware.ts)

## API client

All backend calls go through [`lib/api/client.ts`](lib/api/client.ts):

1. Read Supabase session from browser
2. Attach `Authorization: Bearer <access_token>`
3. `fetch` to `NEXT_PUBLIC_BACKEND_API_URL` (default `http://localhost:4000`)

Feature wrappers in [`lib/api/`](lib/api/): `today.ts`, `today-chat.ts`, `journal.ts`, `billing.ts`, `calendar.ts`, etc.

## Key components

| Feature | Components |
|---------|------------|
| Today chat | `components/app/today-chat.tsx`, `today-tabs.tsx` |
| Journal | `components/app/journal-tab.tsx` |
| Calendar | `components/app/calendar-view.tsx`, `google-calendar-card.tsx` |
| Settings | `components/app/settings-view.tsx` |
| Billing | `components/billing/pro-checkout-button.tsx`, `lib/billing/use-billing-checkout.ts` |
| Shell | `components/app/app-shell.tsx` |

## Environment variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Anon/publishable key |
| `NEXT_PUBLIC_BACKEND_API_URL` | Backend API base (e.g. `http://localhost:4000`) |
| `NEXT_PUBLIC_LAUNCH_FREE_PERIOD` | Set `true` during launch (hides billing UI) |
| `BACKEND_API_URL` | Server-side backend URL if used |

Secrets (API keys, service role) belong in **Backend/.env only**, not here.

Paddle checkout uses the client token returned from `POST /api/billing/checkout` — not a frontend env var for the secret.

## Local storage conventions

Today page caches per local date:

- `kyro-today-chat:YYYY-MM-DD`
- `kyro-today-sub:YYYY-MM-DD`

See [docs/flows/today-and-planning.md](../docs/flows/today-and-planning.md).

## Project docs

- [Root README](../../README.md)
- [Architecture](../../docs/architecture.md)
- [Flow docs](../../docs/flows/)
- [Backend README](../../Backend/README.md) — env vars and API details
