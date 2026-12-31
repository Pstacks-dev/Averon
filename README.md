# Averon

**Every operation. One platform.**

A modular business operations workspace for appointments, quotations, payments, inventory, jobs, approvals and customer retention.

## Stack
- Bun workspaces and runtime
- React + Vite + TypeScript
- Hono API on Bun
- Supabase Auth + PostgreSQL

## Start locally
1. Install Bun from https://bun.sh.
2. Configure the Supabase values in apps/web/.env.local and the API environment.
3. Run bun install.
4. Run bun run dev:api and bun run dev:web in separate terminals.
5. Open http://localhost:5173.

## Authentication
Email/password sign-up and sign-in, email confirmation return handling, password recovery, persistent sessions and sign-out are implemented with Supabase Auth. The API also exposes GET /api/v1/me, which verifies a bearer access token with Supabase Auth before returning the authenticated user identity.

See docs/AUTH_SETUP.md for project configuration and redirect URL setup.
