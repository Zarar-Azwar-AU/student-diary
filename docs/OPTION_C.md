# Option C — full Vercel migration plan

This is a migration plan only. It is **not implemented**, and it is **not** a hosting-only change. The running app stores data in Cloudflare D1 and serves the API from a Cloudflare Worker. Moving that to Vercel means replacing the database, the SQL driver, and the request runtime.

## What would change

| Today | Target |
| --- | --- |
| Cloudflare D1 (SQLite) | Postgres (Neon, or another Vercel Marketplace Postgres) |
| `drizzle-orm/d1` in `worker/src/db/d1.ts` | `drizzle-orm/node-postgres` or `drizzle-orm/neon-http` behind the same `Repo` interface |
| Cloudflare Worker `worker/src/index.ts` | Vercel Functions (or a single Node serverless route) that call `handleRequest` |
| D1 migrations in `drizzle/migrations/*.sql` | Postgres migrations generated from `worker/src/db/schema.ts` (types, booleans, and `text` timestamps need a pass) |
| Image bytes in `attachment_chunks` | Vercel Blob, still behind `saveAttachment` / `readAttachment` |
| `wrangler.toml` D1 binding | `DATABASE_URL` (and `BLOB_READ_WRITE_TOKEN`) in Vercel env, never in the client bundle |
| Vite dev proxy to `wrangler dev` | Vite proxy to `vercel dev`, or a local Postgres |

`worker/src/app.ts` and the React client can stay. They already talk to a `Repo` and to `/api`. That split is the part that makes the move possible.

## Data migration

1. Freeze writes (or accept a short demo-only cutover).
2. Export each D1 table to CSV or JSON with `wrangler d1 execute --remote`.
3. Create the Postgres schema from the Drizzle models. Replace SQLite `integer` booleans with `boolean`. Keep ISO-8601 `timestamptz` columns instead of plain text if you want real date queries.
4. Load rows in the same order as `applySeed`: users, classes, assignments, guardian links, homework, statuses, comments, attendance, notes, meetings, announcements, acknowledgments, notifications, audit, then settings.
5. Reassemble `attachment_chunks` into Blob objects and store the Blob URL on `homework` instead of the chunk rows.
6. Run the permission tests against the new repository implementation before pointing the UI at it.

## Environment

- Server-only: `DATABASE_URL`, Blob token, and any future session secret.
- Client: keep `VITE_API_BASE_URL` empty so the browser calls same-origin `/api`. Do not put the database URL in Vite env.
- Delete the D1 binding and the Worker origin rewrite in `vercel.json` once the functions live on the same project.

## What would not be enough

Changing `vercel.json` to serve the Worker, or swapping the build command, does not move the database or the permission checks. The API process has to run where it can open Postgres, and the Drizzle adapter has to change. Until that work is done, Option A (Worker + D1) and Option B (Vercel static app rewriting `/api` to the Worker) are the supported deployments.
