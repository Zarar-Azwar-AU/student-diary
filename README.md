# Student Diary

A small, role-based diary for a fictional school, Oakridge Academy. Teachers record attendance and homework, students and linked parents read what is theirs, the principal schedules meetings and publishes notices, and an admin maintains demo accounts. The interface follows the Academic Continuum design: calm surfaces, a left navigation rail on desktop, and a bottom navigation bar on a phone.

Authentication is **demo mode**. You pick a seeded person. The API still loads that person from the database and checks every read and write. Nothing in the browser is trusted as a role.

## What is real and what is simulated

**Real**

- REST API permission checks for principal, admin, teacher, student, and parent
- Cloudflare D1 persistence through a repository layer (`worker/src/db/repo.ts`, Drizzle in `worker/src/db/d1.ts`)
- Homework, attendance, progress notes, meetings, announcements, notifications, and the admin audit log
- Image checks on the client and the server (JPEG, PNG, GIF, WEBP, 1 MB). Bytes are stored in D1 as `attachment_chunks` because a D1 statement is limited to about 100 KB
- In-app notifications, including parent notices when a mark changes to absent or late
- A downloadable `.ics` file for a meeting (a calendar file, not a Google or Apple API call)
- Validation with Zod, ISO-8601 UTC timestamps, and browser-locale formatting

**Simulated**

- Sign-in. There is no password, SSO, Google Workspace, or WhatsApp OTP. The header **Demo mode** switches the acting user.
- Email, SMS, and push. The product never claims they were sent. Every generated notice includes `In-app only. No email or SMS was sent.`
- Guardian acknowledgment. It is stored text plus three confirmations. It is not a legally binding e-sign service.
- “Live academic session” is a status label, not a connection to a student information system.

Production image storage should be object storage (for example Cloudflare R2). The chunk table is a demo stand-in. See `docs/OPTION_C.md` for a Postgres and Vercel Functions migration. That move is not implemented; it is not a hosting-only change.

## Demo roles

| Profile | Role | Can |
| --- | --- | --- |
| Mrs. Claire Henderson | Teacher, Grade 5-B | Attendance, homework, notes, and meetings for 5-B only |
| Ms. Sarah Jenkins | Teacher, Grade 6-B | The same, for 6-B only |
| Leo Miller | Student, Grade 5-B | His homework, attendance, notes, and his private questions |
| Maya Miller | Student, Grade 2-A | Hers only. Leo cannot open her notes |
| Sarah Miller | Parent of Leo and Maya | Those two children. She cannot open Aarav Patel |
| Dr. Arthur Sterling | Principal | School counts, read-only attendance, meetings, school notices |
| Alex Vance | Admin | Users, teacher assignments, guardian links, school settings, audit log. Cannot read or edit attendance or progress notes |
| Jordan Hale | Pending teacher | Shown on the sign-in screen and rejected by the API until an admin activates the account |

Mark Miller is linked to Leo as `needs_review`, so he cannot read Leo until an admin marks the link active. Reset demo data puts the seed roster back, including that link.

Screen-by-screen behavior, buttons, validation, and empty states are in [docs/SCREENS.md](docs/SCREENS.md).

## Local setup

Requires Node.js 22.x.

```bash
npm ci
npm run db:migrate
npm run dev
```

- API: `wrangler dev` on port 8787, local D1
- App: Vite on port 5173, proxying `/api` to the Worker

The first API request seeds the database when `school_settings.ready` is not set. You can also generate and load SQL yourself:

```bash
npm run db:seed
```

`db:seed` writes `drizzle/seed.sql` from `worker/src/seed/plan.ts` and executes it against the local D1 database. Dates in the seed are relative to the moment it runs, so “today” matches the day you seed.

Open http://127.0.0.1:5173 and choose a profile. A link such as `http://127.0.0.1:5173/dashboard?demo=user_claire` signs in as that seeded id. **Reset demo data** is on Profile.

```bash
npm test
npm run typecheck
npm run build
npm run build:client
```

`build` typechecks, builds the static client to `dist/client`, and bundles the Worker with esbuild. `build:client` is the Vite SPA build used by Vercel.

Copy `.env.example` to `.env` only if the browser should call a Worker origin directly. Leave `VITE_API_BASE_URL` empty for the Vite proxy and for the Vercel rewrite.

## API shape

- Header on every authenticated call: `X-Demo-User-Id: user_claire` (or another seeded id)
- Success: `{ "data": ... }`
- Failure: `{ "error": { "code", "message", "details?" } }`
- `GET /api/health` and `GET /api/demo/profiles` do not need a user

There are no secrets in client code. `.env.example` only has the optional public API origin.

## Database

Tables: `users`, `classes`, `teacher_assignments`, `guardian_links`, `homework`, `homework_status`, `homework_comments`, `attendance`, `progress_notes`, `meetings`, `announcements`, `announcement_acknowledgments`, `notifications`, `audit_events`, `school_settings`, `attachment_chunks`.

`teacher_assignments`, `school_settings`, `announcement_acknowledgments`, and `attachment_chunks` support class assignment, school settings, acknowledgments, and 1 MB images. The core diary tables are the rest of the list.

Migrations live in `drizzle/migrations`. Drizzle models live in `worker/src/db/schema.ts`. Handlers depend on the `Repo` interface, not on D1 directly, so the storage adapter can be replaced later.

Attendance saves and admin changes append `audit_events`.

## Option A — Cloudflare Worker and D1

The Worker serves `/api/*` and, after `npm run build:client`, the static app from `dist/client` (`[assets]` in `wrangler.toml`).

1. `npx wrangler login`
2. `npx wrangler d1 create student-diary`
3. Put the printed id in `wrangler.toml` as `database_id`, replacing `00000000-0000-0000-0000-000000000000`.
4. `npm run db:migrate:remote`
5. `npm run db:seed:remote`
6. `npm run build:client`
7. `npx wrangler deploy`

The first remote request also seeds an empty database. `db:seed:remote` is the explicit path.

Check:

```bash
curl -sS "https://student-diary.<your-subdomain>.workers.dev/api/health"
curl -sS "https://student-diary.<your-subdomain>.workers.dev/api/me" \
  -H "x-demo-user-id: user_leo"
```

The Worker name in `wrangler.toml` is `student-diary`. Cloudflare will show the real `*.workers.dev` host after deploy.

## Option B — static app on Vercel, API on Cloudflare

Deploy the Worker with Option A first. The Vercel project only builds the SPA and proxies `/api`.

`vercel.json` already sets:

- `$schema`
- `installCommand`: `npm ci`
- `buildCommand`: `npm run build:client`
- `outputDirectory`: `dist/client`
- rewrite `/api/:path*` → `https://student-diary-api.<your-subdomain>.workers.dev/api/:path*`
- SPA fallback to `/index.html`

**Replace** `https://student-diary-api.<your-subdomain>.workers.dev` with the Worker origin from Option A. Do not point it at a third-party host. The browser keeps calling relative `/api`, so this file is the place the origin is configured. `VITE_API_BASE_URL` can override that at build time if you intentionally want the browser to call the Worker directly; leave it empty for the rewrite.

Vercel project settings, if you set them in the dashboard as well:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build:client` |
| Output directory | `dist/client` |
| Node.js | 22.x |

`package.json` already sets `"engines": { "node": "22.x" }`.

### Verify the rewrite

Use the Vercel URL, not the Worker URL. Both calls should return JSON from the Worker (`data` or `error`), not the SPA `index.html`.

```bash
APP="https://<your-vercel-app>.vercel.app"

curl -sS "$APP/api/health"

curl -sS -X POST "$APP/api/me/preferences" \
  -H "content-type: application/json" \
  -H "x-demo-user-id: user_leo" \
  -d '{"timeStyle":"medium"}'
```

`GET /api/health` should include `"ok": true`. The POST should include `"timeStyle": "medium"`. A response that is HTML means the rewrite did not match.

## Option C

Not implemented. [docs/OPTION_C.md](docs/OPTION_C.md) describes replacing D1 and the Worker with Postgres and Vercel Functions.

## Values you must fill in before a real deploy

1. `database_id` in `wrangler.toml` (from `wrangler d1 create student-diary`). The committed value is the nil UUID so local `wrangler dev` can start.
2. The Worker origin in `vercel.json` (`https://student-diary-api.<your-subdomain>.workers.dev`). Replace `<your-subdomain>` and, if your deploy uses a different workers.dev host, the whole origin.

No other secrets are required for the demo.
