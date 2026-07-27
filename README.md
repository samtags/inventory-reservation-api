# Inventory Reservation API

- **GitHub repo:** https://github.com/samtags/inventory-reservation-api
- **Deployed URL (Vercel):** https://inventory-reservation-api-three.vercel.app
- **Demo video:**

## Overview

A backend API for a fictitious store that has several options to manage inventory reservation — creating items, reserving quantity for a customer, confirming or cancelling a reservation, and expiring stale holds.

## Assumptions

- **Prevent cancelling a confirmed reservation.** Once a reservation is confirmed, its
  quantity is permanently deducted from inventory. Allowing a cancel afterward would cause a
  silent quantity leak: the reservation would look cancelled with no sale, but the deducted
  stock is never restored — inventory quietly shrinks with no record of why. So cancelling
  a confirmed reservation returns `409 Conflict` instead of silently succeeding.
  - Retrying the _same_ action on a terminal state (confirm → confirm, cancel → cancel) is
    idempotent and returns `200` with the unchanged final state.
  - Attempting a _different_ action on a terminal state reached another way
    (cancel after confirm, confirm after expiration) returns `409`.

## Setup

### 1. Database

- Create a [Supabase project](https://supabase.com)
- In your newly created project, run the migration files from `supabase/migrations` in the Supabase SQL Editor
  ![Supabase SQL Editor](docs/setup/0-open-sql-editor.png)
  Note: You may skip this step for now. Refer to this section if migrations are not run properly in dev server.

### 2. Environment variables

Create `.env` from `.env.example`

- `DATABASE_URL` Go to you Supabase project and get the **Session pooler** connection string.
  **Not the Direct connection string**.
  - To find it in the project dashboard:
    1. Click the "Copy" and Click **Get Connected** button.
       ![Click "Get Connected"](docs/setup/1-get-connected.png)
    2. Click **Direct connection string**.
       ![Click "Direct connection string"](docs/setup/2-direct-connection-string.png)
    3. Select **Session pooler**.
       ![Select "Session pooler"](docs/setup/3-session-pooler.png)
    4. Copy the **Connection string**.
       ![Copy the "Connection string"](docs/setup/4-copy-connection-string.png)
    5. Paste the value in the .env `DATABASE_URL`

Why not use Direct connection string?
Issue Encountered using Direct connection string:

- Supabase's direct connection host (`db.<project-ref>.supabase.co`) only has an `AAAA` (IPv6) DNS record. If your network/ISP can't route IPv6, `pg` fails with `EHOSTUNREACH` before ever reaching Postgres. The Session pooler host (`aws-0-<region>.pooler.supabase.com:5432`) is IPv4-reachable and behaves like a normal Postgres connection (unlike the Transaction pooler / pgbouncer, which doesn't play well with `SELECT ... FOR UPDATE`-style transactional locking). reusing the direct connection's username.

### 3. Development: How to run API locally?

- Node version is pinned via `.nvmrc` / `package.json` `engines` (`>=24.11.0`). If using nvm:
  ```
  nvm use
  ```
- Install dependencies:
  ```
  npm install
  ```
- Start the local dev server:
  ```
  npm run dev
  ```

### 4. Deployment: How to Deploy in Vercel

1. **Import the project**
   - Go to [vercel.com/new](https://vercel.com/new) and select the GitHub repo.
   - **Framework Preset:** leave as **Other** — do not manually pick Express/Node; let Vercel’s zero-config detection handle the Express app in `src/index.ts`.
   - **Build Command**, **Output Directory**, and **Install Command:** leave all as defaults.
   - **Root Directory:** `./` (repository root).

   ![Import Git repository on Vercel](docs/deploy/1-import-repo.png)

2. **Set environment variables**
   - Expand **Environment Variables** and add `DATABASE_URL` (same **Session pooler** connection string as in step 3 / local `.env`).
   - Scope it to **Production** and **Preview** (or **Production and Preview**) so preview deployments can reach the database.

   ![New project: framework, root directory, and DATABASE_URL](docs/deploy/2-new-project-env.png)

3. **Deploy**
   - Click **Deploy**. Vercel installs dependencies, builds, and publishes the app.
   - When the deployment is **Ready**, use the assigned `*.vercel.app` domain (and any custom domains you add later).

   ![Deployment Ready with vercel.app URL](docs/deploy/3-deployment-ready.png)

After deploy, confirm **Swagger UI** at `https://<your-domain>/docs` and **OpenAPI JSON** at `/openapi.json`.

## How to reproduce concurrency scenarios

Two scenarios are covered, each in its own test file under `tests/concurrency/`:

| Scenario            | What it verifies                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| **Request overlap** | 10 customers race for 5 units — only 5 win, the rest are rejected, and stock never goes negative. |
| **Safe retry**      | A retried confirm won't deduct stock twice; a retried cancel won't release stock twice.           |

### How to run

From the project root:

```
npm run test:concurrency
```

This launches the Vitest UI and automatically opens a browser showing the results of both test files.

![Vitest UI showing 2 passing tests](docs/concurrency/0-test-results.png)

### Inspecting a scenario

1. **Select a test case** in the left panel:
   - _Prevents overselling when request overlap_ (`overselling.test.ts`)
   - _Safely handles retry request without double deduction or double release_ (`retry.test.ts`)

2. **Click the "Console" tab** to see the step-by-step log output — item quantities before and after the race, per-request success/failure, and a final summary.

   ![Console tab showing race results](docs/concurrency/1-console-output.png)

3. **Optionally click the "Code" tab** to read the full test script.

## Known limitations / trade-offs

This implementation had more time available than the assignment's suggested 4-hour window, so the items below are intentional design decisions rather than time-driven shortcuts:

- **No authentication/authorization.** `customer_id` is a client-supplied string, not verified against any identity system — matches the assignment's explicit scope (no user registration system required), but a production system would need this.
- **Rate limiting not implemented.** Listed as optional in the spec; not added since it wasn't needed for correctness.
- **Reservation expiration is not automatic.** Expired reservations are only released when `POST /v1/maintenance/expire-reservations` is called — by design (no background workers/queues required), but a real deployment would need something (cron job, scheduled function) to call it periodically for holds to free up promptly.
- **Reservation expiry window is fixed at 3 minutes** via a database default, not configurable.
- **`npm test` opens an interactive browser UI** (`vitest --ui`) rather than running headless — chosen so a reviewer gets visual, step-by-step proof of the concurrency scenarios, but it's not CI-pipeline-friendly as-is.

## Agentic Setup

If an AI coding agent is asked to set this project up locally (e.g. "Setup the project locally"), it should follow these steps in order:

1. Check the Node version against `.nvmrc` — run `nvm use` if `nvm` is available, otherwise
   verify `node -v` satisfies the `engines.node` range in `package.json`.
2. Run `npm install`.
3. Check whether `.env` exists. If not, copy `.env.example` to `.env`.
4. Check whether the Supabase-related variables in `.env` are still empty/placeholder values
   (see `.env.example` for the exact names). These cannot be obtained automatically — stop here and tell the user to:
   - Create a Supabase project
   - Copy the Session pooler connection string. - Guide the user in setting up the .env DATABASE_URL from Environment variables section.
5. Once `.env` is filled in, start the local dev server: `npm run dev`.
6. Report back to the user: the local URL (e.g. `http://localhost:${port}`), and that Swagger UI is available at `/docs`.

Agents should not fabricate or guess Supabase credentials, and should not proceed past step 4 until the user confirms `.env` has been filled in.
