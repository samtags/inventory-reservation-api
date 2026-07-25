# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

An "Inventory Reservation API" take-home assignment: a backend API for a fictitious store
that lets customers place time-limited reservations on item inventory, then confirm, cancel, or let them expire.

Required stack (fixed by the assignment, not a choice):

- Express.js with TypeScript
- Supabase (PostgreSQL) as the database
- Vercel for deployment

Required deliverables: source code, `README.md`, `.env.example`, a single SQL migration file
that creates the full schema and runs cleanly in Supabase's SQL Editor with no manual steps,
Swagger UI at `/docs` plus OpenAPI JSON at `/openapi.json`, and a deployed Vercel URL.

## What's important

Correctness under concurrency is the top priority for this project:

- preventing overselling when reservation requests race each other
- retry-safe confirm/cancel (no double-deduct, no double-release)

Because Vercel deploys this as stateless serverless functions, concurrency safety cannot rely
on an in-process JS lock/mutex — separate requests may not share memory. It has to be
enforced in Postgres itself (e.g. an atomic conditional
`UPDATE items SET available = available - qty WHERE available >= qty`, or
`SELECT ... FOR UPDATE` inside a transaction).

## Design decisions already settled

(see README.md "Assumptions")

- Reservation state machine: `PENDING` → `CONFIRMED` | `CANCELLED` | `EXPIRED` (all terminal).
- Retrying the _same_ action on a terminal state (confirm→confirm, cancel→cancel) is
  idempotent: returns `200` with the unchanged final state.
- Attempting a _different_ action on a terminal state reached another way (cancel after
  confirm, confirm after expiration) returns `409 Conflict` — chosen specifically to avoid a silent quantity leak, where a cancel would appear to succeed without the deducted stock
  ever being restored.

## Project structure

Layered Controller–Service–Repository architecture:

- **Routes** — endpoint wiring only (method + path → controller function), no logic.
- **Controllers** — HTTP concerns: parse the request, call one service method, shape the
  response/status code. No business rules, no SQL.
- **Services** — business logic: the reservation state machine, idempotency rules, deciding
  which repository calls to make. No knowledge of `req`/`res`, no SQL.
- **Repositories** — the only layer that touches the database. Includes the atomic queries
  that enforce concurrency safety (e.g. conditional `UPDATE ... WHERE` guards).

```
src/
  index.ts
  dev.ts
  docs/
  routes/
    <module>.routes.ts
  controllers/
    <module>.controller.ts
  services/
    <module>.service.ts
  repositories/
    <module>.repository.ts
  utils/
    errors/
      index.ts
    db/
      client.ts
  validation/
  middleware/
    errorHandler.ts
    validateRequest.ts
  types/
supabase/
  migrations/0001_init.sql
tests/
  concurrency.test.ts
package.json
tsconfig.json
```

There is no `api/` folder — `src/index.ts` exports the Express app directly, which is what
Vercel's zero-config Express detection picks up on deploy. `src/dev.ts` imports that same
app and calls `.listen()`; it exists purely for local dev (`npm run dev`, via `tsx watch`) so running the API locally doesn't depend on the Vercel CLI or being linked to a Vercel
project/team.

## Working with this repo

AI assistance on this project is scoped to brainstorming, documentation, and test/validation code — the application/business logic will be written by the developer.

`README.md` is the running source of truth for decisions made so far (assumptions, setup, known limitations). Keep it in sync as the implementation progresses rather than letting
decisions live only in conversation history.

If asked to set this project up locally, follow `README.md`'s "Agentic Setup" section — it lists exactly which steps to run automatically and where to stop and hand off to the user (Supabase project creation, credentials).
