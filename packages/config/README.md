# Config

Shared ESLint/TypeScript config used across all apps and packages in this monorepo.

- `tsconfig/base.json` — extend from apps/packages via `"extends": "@bulkbasket/config/tsconfig/base.json"`.
- `eslint/base.js` — flat config, extend via `module.exports = [...require('@bulkbasket/config/eslint/base.js'), ...]`.