# MyTracker Job

MyTracker Job is a Next.js application for tracking job applications and
personal finances. The browser extension remains a separate client and sends
captured applications to the same API.

## Stack

- Next.js App Router and React
- Next.js Route Handlers
- Supabase Postgres (database) + Supabase Storage (CV files)
- Material UI
- Chrome/Edge Manifest V3 browser extension

## Project layout

```text
src/
  app/                 Next.js pages and API route handlers
  components/          Shared client-side UI
  screens/             Feature screens
  server/              Supabase client, auth helper, response mappers
browser-extension/     Job capture extension
supabase/schema.sql    Database schema + RPC functions (run in Supabase SQL Editor)
scripts/               Data import helper (Mongo export -> Supabase)
```

## Local development

Use Node.js 20.9 or newer.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Create a Supabase project and run `supabase/schema.sql` in the Supabase SQL Editor.
4. Create a Supabase Storage bucket named `cv` (private). You can change the name via `SUPABASE_CV_BUCKET`.
5. Set env vars in `.env.local`:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose to client)
   - `JWT_SECRET` (strong private secret)
   - `SUPABASE_CV_BUCKET=cv` (optional)
6. Start the app with `npm run dev`.
7. Open `http://localhost:3000`.

## Deploy (Vercel + Supabase)

1. Push this repo to GitHub (do **not** commit `.env.local` or `migration/` exports).
2. In Supabase: run `supabase/schema.sql`, create private bucket `cv`.
3. In Vercel: import the GitHub repo as a Next.js project.
4. Add Vercel Environment Variables (Production/Preview as needed):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `SUPABASE_CV_BUCKET` (optional, default `cv`)
5. Deploy.

Notes:
- CV files are stored in Supabase Storage (not local filesystem), so they work on Vercel.
- `SUPABASE_SERVICE_ROLE_KEY` is used only in server route handlers; keep it server-only.
- The app uses a custom JWT stored in `localStorage` (existing auth model).

## Migrating existing MongoDB data

This workspace already includes a Mongo export helper flow:

- Exported data is placed in `migration/mongo-export/` (gitignored; may contain personal data).
- `users.private.json` includes password hashes for migration and must remain local/private.

To import into Supabase (after schema is created):

```bash
node --env-file=.env.local scripts/import-mongo-to-supabase.mjs
```

The import preserves original IDs and upserts rows, so it can be re-run safely.

## API

The app exposes the existing API contracts under `/api`:

- `/api/auth/register` and `/api/auth/login`
- `/api/applications` and `/api/applications/[id]`
- `/api/applications/capture` and `/api/applications/[id]/bookmark`
- `/api/assets` and `/api/assets/[id]`
- `/api/transactions` and `/api/transactions/[id]`
- `/api/cv/upload-cv` and `/api/cv/download-cv`

Most data endpoints require the existing bearer JWT. CV upload and download
also require authentication.

## Checks

- `npm run lint`
- `npm run build`
