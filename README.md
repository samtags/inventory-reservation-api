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

## Reproducing concurrency scenarios

## Known limitations / trade-offs

## Agentic Setup

If an AI coding agent is asked to set this project up locally (e.g. "Setup the project
locally"), it should follow these steps in order:

1. Check the Node version against `.nvmrc` — run `nvm use` if `nvm` is available, otherwise
   verify `node -v` satisfies the `engines.node` range in `package.json`.
2. Run `npm install`.
3. Check whether `.env` exists. If not, copy `.env.example` to `.env`.
4. Check whether the Supabase-related variables in `.env` are still empty/placeholder values
   (see `.env.example` for the exact names). These cannot be obtained automatically — stop
   here and tell the user to:
   - Create a Supabase project
   - Run `supabase/migrations/0001_init.sql` in the Supabase SQL Editor
   - Copy the project's API URL, keys, and connection string into `.env`
5. Once `.env` is filled in, start the local dev server: `npm run dev`.
6. Report back to the user: the local URL (e.g. `http://localhost:3000`), and that Swagger UI is available at `/docs`.

Agents should not fabricate or guess Supabase credentials, and should not proceed past step 4 until the user confirms `.env` has been filled in.
