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
2. Copy `.env.example` to `.env` and configure the API values.
3. Run `bun install`.
4. Run `bun run dev:api` and `bun run dev:web` in separate terminals.
5. Open http://localhost:5173.

This is an initial scaffold, not a production-ready application. Authentication and database-backed workflows are next.
