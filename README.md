# MyTracker Job

MyTracker Job is a Next.js application for tracking job applications and
personal finances. The browser extension remains a separate client and sends
captured applications to the same API.

## Stack

- Next.js App Router and React
- Next.js Route Handlers
- MongoDB through Mongoose
- Material UI
- Chrome/Edge Manifest V3 browser extension

MongoDB is intentionally retained for this consolidation stage. The existing
codebase uses MongoDB and no PostgreSQL schema or export was available to
validate a safe data migration.

## Project layout

```text
src/
  app/                 Next.js pages and API route handlers
  components/          Shared client-side UI
  pages/               Existing feature screens
  server/              MongoDB connection, auth helper, and Mongoose models
browser-extension/     Job capture extension
storage/cv/            Local CV files (ignored by Git)
```

## Local development

Use Node.js 20.9 or newer.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `MONGO_URI` to the existing MongoDB connection string and set a strong,
   private `JWT_SECRET`. Do not commit `.env.local`.
4. Start the app with `npm run dev`.
5. Open `http://localhost:3000`.

The backend uses MongoDB transactions for transaction updates and deletes, so
the MongoDB deployment must support replica-set transactions.

## API

The app exposes the existing API contracts under `/api`:

- `/api/auth/register` and `/api/auth/login`
- `/api/applications` and `/api/applications/[id]`
- `/api/applications/capture` and `/api/applications/[id]/bookmark`
- `/api/assets` and `/api/assets/[id]`
- `/api/transactions` and `/api/transactions/[id]`
- `/api/cv/upload-cv` and `/api/cv/download-cv`

Most data endpoints require the existing bearer JWT. CV upload and download
also require authentication in the Next.js version.

## Checks

- `npm run lint`
- `npm run build`

## Deployment status

This consolidation is not yet ready for production deployment. CV files are
currently stored on the local filesystem, which is not persistent across
Vercel function instances. A persistent storage provider and migration of any
existing CV files must be configured before deploying. The application still
uses MongoDB; Supabase PostgreSQL has not been connected and no database data
has been migrated.

Before exposing the app publicly, configure deployment access protection and
review the existing JWT/localStorage authentication design. Do not expose
database credentials to client-side code.
