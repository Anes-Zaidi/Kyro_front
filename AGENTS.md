# AGENTS.md — Kyro WebApp (Next.js)

This is the frontend package. Root conventions: [`../../AGENTS.md`](../../AGENTS.md).

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Auth & onboarding routing

| Concern | Code |
|---------|------|
| Middleware session + redirects | `lib/supabase/middleware.ts` |
| Protected / app path lists | `lib/auth/routes.ts` |
| Post-login / OAuth destination | `lib/auth/post-auth.ts` |
| OAuth code exchange | `app/auth/callback/route.ts` |

Rules:

- Authenticated user **without** a profile on `/`, `/login`, or `/signup` → redirect to `/onboarding`.
- Authenticated user **with** a profile on `/onboarding` → `/today` (unless `?retest=1`).
- Honor `?next=` only when it is an **app path** (`isAppPath`) **and** the user already has a profile. Never honor `?next=/` for new users.
- Profile existence = `GET /api/profile` returns 200 (404 = needs onboarding). Fail-open to “has profile” if the backend is unreachable.

Full flow: [Backend/docs/flows/onboarding-and-auth.md](../../Backend/docs/flows/onboarding-and-auth.md).

## Voice dictation

| File | Role |
|------|------|
| `components/app/mic-button.tsx` | Mic UI + Web Speech API |
| `lib/dictation-support.ts` | Browser / secure-context detection |

- Supported: **Chrome, Edge** (and other Chromium) on `https://` or `localhost`.
- Unsupported: Firefox, Safari — disabled button + browser-specific message; users type instead.
- Call `recognition.start()` **synchronously** inside the click handler. Do not `await getUserMedia` before `start()` (breaks gesture / can hang on Windows).
- Show **Starting…** / **Listening…** status; surface errors (blocked mic, network, timeout).
- Interim + final transcripts: brain dump, today chat, and onboarding unload all use the same `onTranscript(text, isFinal)` pattern.

Details: [Backend/docs/flows/dictation.md](../../Backend/docs/flows/dictation.md).

## API client

All app data via `lib/api/client.ts` → Express with Bearer JWT. Never write Postgres from the browser.

## UI notes

- One app chrome bar in `app-shell.tsx` (do not reintroduce a second top bar).
- React: all hooks before any conditional return.
- Prefer existing design tokens / CSS variables in `app/globals.css`.
- Assistant chat content goes through `AssistantMarkdown` (`components/app/assistant-markdown.tsx`); user bubbles stay plain text.

## Docs

- [WebApp README](README.md)
- [Root README](../../README.md)
- [Backend docs](../../Backend/docs/)
