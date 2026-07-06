# Vendor App

React Native (Expo) — see [docs/vendor-flow.md](../../docs/vendor-flow.md).

Dev: `pnpm --filter @bulkbasket/vendor-app web` (needs the API running — see [apps/api/README.md](../api/README.md)). Verified in this sandbox via Expo's web output (no iOS/Android simulator available here); native builds are untested.

Login is mobile number + OTP, no password. In this phase OTP delivery is a dev-only mock — the API logs the OTP and also returns it in the request-OTP response, since there is no Msg91 account configured here.
