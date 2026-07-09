# 🪓 John Lumber

Tap in when you get to the office, tap out when you leave. John counts the
hours, tallies your qualifying days, and tracks them against your monthly
office-attendance target — so you don't have to.

Built with Next.js (App Router), Prisma/Postgres, and Auth.js (Google sign-in).
Sign in and a personal record is created automatically — nothing to set up
per user.

## How it works

- **Sessions**: tap the big button to check in; tap again to check out.
  Multiple sessions in a day (e.g. leaving for lunch) accumulate.
- **Qualifying day**: a calendar day counts once your cumulative time in the
  office reaches **5 hours** (`QUALIFYING_HOURS` in `src/lib/attendance.ts`).
  Days are computed in your timezone (auto-detected from the browser).
- **Monthly target**: **8 qualifying days** by default
  (`DEFAULT_MONTHLY_TARGET`), adjustable per month from the History page
  ("⋯ Adjust target for this month").
- **Forgot to check out**: a session left open for more than 16 hours
  (`AUTO_CLOSE_AFTER_HOURS`) is auto-closed and flagged ⚠️ so you can correct
  it in History.
- **Manual edits**: any session's times can be edited or deleted from
  History; edited sessions are flagged ✎.
- A session that crosses midnight is attributed entirely to the day it
  started on (documented simplification).

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Database | PostgreSQL |
| ORM | Prisma 7 (client engine + `@prisma/adapter-pg`) |
| Auth | Auth.js (NextAuth v5) with Google OAuth |
| Styling | Tailwind CSS v4 |
| Hosting | Railway (single service + Postgres plugin) |

## Local development

Requires Node.js 22+ and a Postgres database.

```bash
npm install
cp .env.example .env   # fill in the values below
npm run db:migrate     # applies prisma/migrations to your database
npm run dev
```

Open http://localhost:3000.

### Environment variables

See `.env.example` for the full list. To use Google sign-in locally:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   create an OAuth 2.0 Client ID (Web application).
2. Add `http://localhost:3000/api/auth/callback/google` as an authorized
   redirect URI.
3. Set `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` from the created client.
4. Generate `AUTH_SECRET` with `npx auth secret`.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `AUTH_SECRET` | Session encryption secret |
| `AUTH_URL` | Public URL of the app (used for OAuth callbacks) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth client |
| `CRON_SECRET` | Bearer token required to call `/api/cron/auto-close` |

### Tests

```bash
npm run test
```

Unit tests cover the qualifying-day and monthly-target logic in
`src/lib/attendance.ts` — the only real business logic in the app.

## Deploying to Railway

1. Create a new Railway project from this GitHub repo.
2. Add a **Postgres** plugin to the project — Railway wires `DATABASE_URL`
   into the app service automatically.
3. Set the remaining environment variables from the table above
   (`AUTH_SECRET`, `AUTH_URL` = your Railway public domain, `AUTH_GOOGLE_ID`,
   `AUTH_GOOGLE_SECRET`, `CRON_SECRET`).
4. Add `<AUTH_URL>/api/auth/callback/google` as an authorized redirect URI on
   the Google OAuth client.
5. Deploy. `npm install` runs `prisma generate` (via `postinstall`), and
   `npm start` runs `prisma migrate deploy` before starting the server, so
   schema migrations apply automatically on every deploy.
6. (Optional) Add a Railway **Cron Schedule** that calls
   `POST /api/cron/auto-close` with an `Authorization: Bearer <CRON_SECRET>`
   header once an hour, to auto-close forgotten check-ins in a timely way.
   Without it, forgotten sessions are still resolved lazily — the qualifying
   day math treats an open session's elapsed time as ongoing until it's
   closed — but the ⚠️ flag and capped duration only get written once the
   cron (or a manual toggle) runs.

## Project structure

```
prisma/schema.prisma        Data model (Auth.js adapter + attendance models)
src/lib/attendance.ts       Pure business logic (qualifying days, targets)
src/lib/data.ts             Server-side data fetchers, scoped per user
src/app/actions/attendance.ts  Server Actions (mutations)
src/app/page.tsx            Home screen (toggle + today + month progress)
src/app/history/page.tsx    History screen (month nav, edits, target override)
src/app/sign-in/page.tsx    Google sign-in
src/proxy.ts                Route protection (Next.js 16 proxy, formerly middleware)
```
