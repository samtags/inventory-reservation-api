---
name: agentic-setup
description: Use when asked to set up this project locally (e.g. "setup the project locally", "get this running on my machine"). Walks through Node version check, npm install, .env setup, and starting the dev server — stopping to hand off Supabase project creation and credentials to the user.
---

# Agentic Setup

Follow these steps in order:

1. Check the Node version against `.nvmrc` — run `nvm use` if `nvm` is available, otherwise
   verify `node -v` satisfies the `engines.node` range in `package.json`.
2. Run `npm install`.
3. Check whether `.env` exists. If not, copy `.env.example` to `.env`.
4. Check whether the Supabase-related variables in `.env` are still empty/placeholder values
   (see `.env.example` for the exact names). These cannot be obtained automatically — stop here and tell the user to:
   - Create a Supabase project
   - Copy the Session pooler connection string. - Guide the user in setting up the .env DATABASE_URL from Environment variables section. Do not mention any migration step since it is handled by the dev server automatically.
5. Ask the the user to notify you once `.env` is filled so you can proceed with the next step.
6. Start the local dev server: `npm run dev`
7. Report back to the user: the local URL (e.g. `http://localhost:${port}`), and that Swagger UI is available at `/docs`.

Do not fabricate or guess Supabase credentials, and do not proceed past step 4 until the user confirms `.env` has been filled in.
