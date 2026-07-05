# Build context is the repo root: `docker build -f apps/api/Dockerfile .`
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

# NOTE: every workspace package.json must be copied here (matching what COPY . . brings in
# at the build stage) or pnpm's lockfile freshness check reinstalls everything mid-build.
# Add new apps/packages' package.json below as they're scaffolded (or switch to `turbo prune`).
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages/config/package.json packages/config/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm --filter @bulkbasket/api build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /repo/apps/api/dist ./apps/api/dist
COPY --from=build /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build /repo/apps/api/src/database/migrations ./apps/api/src/database/migrations

WORKDIR /repo/apps/api
EXPOSE 3000
CMD ["node", "dist/main"]
