# API

NestJS (Node.js/TypeScript) — see [docs/tech-stack.md](../../docs/tech-stack.md) and [docs/data-model.md](../../docs/data-model.md).

Owns Auth (JWT), Realtime, and is the only thing that talks to Postgres and external services (Msg91, Expo Push).

Dev: `docker compose up -d postgres` (from repo root), then `pnpm --filter @bulkbasket/api dev`.

First-time setup: copy `.env.example` to `.env`, then `pnpm --filter @bulkbasket/api migrate` and `pnpm --filter @bulkbasket/api seed` (creates the initial Super Admin login).

Container build (from repo root, not this directory): `docker build -f apps/api/Dockerfile -t bulkbasket-api .`