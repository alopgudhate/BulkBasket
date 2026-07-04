# Shared Types

TypeScript interfaces/DTOs for core entities (Society, Flat, Order, Bid, Delivery, Bill, etc. — see [docs/data-model.md](../../docs/data-model.md)), shared between `apps/api` and all client apps so schema changes surface as compile errors, not silent drift.

- `src/society.ts` — `Society`, `CreateSocietyRequest`, `UpdateSocietyRequest`.
- `src/auth.ts` — `SuperAdminLoginRequest`, `LoginResponse`, `AuthenticatedUser`.
- Consumed directly as TS source (no build step) — apps that bundle TS (Next.js via `transpilePackages`, Nest via `ts-node`/`tsc` path resolution) resolve it straight from `src/`.