# BulkBasket — Build Sequence Plan

## Context

The repo currently has only docs and empty `apps/*/README.md` placeholders — nothing is scaffolded or coded. Before writing any code we want an explicit, dependency-driven build order across the 5 apps (api, web, resident-app, distributor-app, vendor-app) and 2 packages (shared-types, config), so that each phase is actually testable against real data rather than hand-waved mocks. This plan is analysis/sequencing only — no code is written in this step. Tooling decisions below were confirmed with the user: **TypeORM** for the DB layer, a **walking-skeleton Phase 0** before full breadth, and **Turborepo** added now on top of the existing pnpm workspaces.

## Tooling decisions (confirmed)

- **ORM/migrations**: TypeORM, with its migration CLI (not `synchronize: true` in any environment) — entities map directly to `docs/data-model.md`.
- **Monorepo orchestration**: Turborepo on top of pnpm workspaces — add `turbo.json` with pipelines for `build`/`lint`/`typecheck`/`test`/`dev`, scoped per app/package.
- **Walking skeleton**: build first, before Phase 1 breadth (see Phase 0).
- **shared-types sync**: hand-authored TS interfaces/DTOs in `packages/shared-types`, validated at the API boundary with `class-validator`/`class-transformer` DTOs in NestJS (TypeORM doesn't generate client types the way Prisma would, so this package is the manual contract — worth CI-checking later that API DTOs and shared-types don't drift, but not blocking Phase 0).
- **Realtime transport**: Socket.io (client-library maturity for React Native beats raw Postgres LISTEN/NOTIFY consumption from 3 mobile apps).
- **Auth module shape**: one NestJS Auth module, pluggable per-role strategies, shared JWT issuance with a role claim — not four independent auth systems. Strategies: Resident/Distributor/Super Admin = password; **Vendor = mobile number + OTP only, no password** (see OTP scope below).
- **API versioning**: URI versioning (`/api/v1/...`) from day one, additive-only schema changes, since mobile clients lag API deploys behind store review.

## Open product-doc gaps

**Resolved during planning (details below), still need to land in docs/data-model.md, resident-flow.md, superadmin-flow.md, tech-stack.md before Phase 2 coding starts:**

- **OTP scope — RESOLVED**: OTP for MVP is scoped to specific flows per role, not a blanket alternate login for everyone:
  - **Resident, Distributor, Super Admin**: password login; OTP only for forgot-password (Resident) and delivery confirmation (Resident, at handoff) — not a parallel general-login path.
  - **Vendor — exception**: Vendor has **no password at all**. Vendor is onboarded manually end-to-end by Super Admin (see Vendor onboarding below), and once onboarded, logs in with **mobile number + OTP (Msg91)** every time — OTP *is* the Vendor login method, not just a recovery path.
  - **Data-model impact**: drop `password_hash` from `User-Vendor` in data-model.md — not needed.

- **Resident-to-Flat binding — RESOLVED, new signup flow**:
  1. Resident enters their **pincode** first.
  2. If the pincode has no onboarded/serviceable society, tell the user "this pincode is not serviceable" — signup stops here.
  3. If serviceable, show a **dropdown of onboarded societies serviceable under that pincode**.
     - If the resident's society isn't in the list, they can **request onboarding** for their society (submits their details) — this request goes to **Super Admin**, who handles the rest of that society's onboarding **offline/manually** (existing manual-onboarding pattern, just a new resident-initiated entry point into it).
     - If the resident finds their society, they fill in remaining basic details (flat number, name, phone, etc.) and the account is created — **the resident is logged in immediately**, but is **gated from cart/ordering actions until Super Admin approves the flat-number ↔ society mapping**.
  - **Data-model impact**: `Society` needs a `pincode` field (harmless to add in Phase 0 — still a zero-FK entity). New entity needed: `SocietyOnboardingRequest` (resident-initiated: pincode, requested society name/address, requester contact details, status, created_at). `Flat`↔`Resident` linkage needs an approval status (e.g. `flat_mapping_status`: `pending_approval` / `approved`) gating write actions (cart/order) but not login/read access.
  - **Flow-doc impact**: `resident-flow.md` needs this signup sequence added (pincode → serviceability check → society dropdown → request-onboarding sub-flow → basic details → gated account). `superadmin-flow.md` needs a new queue: review/approve flat-mapping requests, and review/action society-onboarding requests. `tech-stack.md`'s notification catalog needs two new rows: "society onboarding requested" (Super Admin, in-app+email) and "flat mapping approved" (Resident, in-app+push, unlocks ordering).
  - **Phase impact**: `pincode` column added to `Society` from **Phase 0** itself (trivial, no dependency risk). `SocietyOnboardingRequest` review queue and flat-mapping-approval queue are new **Phase 1** Super Admin screens. Phase 2's resident-app scope grows to include the full pincode→society→request-or-join→gated-account sequence, not just plain self-signup.

- **Vendor onboarding & login — RESOLVED**: Vendor is onboarded **fully manually by Super Admin** (not a self-service "request then set a password" flow) — Super Admin's existing offline verification/reach-out process now directly creates/activates the Vendor account. Once onboarded, Vendor logs in with mobile number + OTP (see OTP scope above) — there is no password-set step to design, because there's no password.
  - **Flow-doc impact**: `vendor-flow.md`'s Login section changes from "Login via mobile or email + password" to "Login via mobile number + OTP." `superadmin-flow.md`'s Vendor Onboarding section becomes the actual account-creation flow, not just a verify-a-request step.
  - **Data-model impact**: `VendorSignupRequest` still captures the initial mobile/email signup *request*; Super Admin onboarding converts it directly into an active `User-Vendor` (no separate password-set step/token to model).
  - **Phase impact**: Phase 1 (Super Admin Vendor onboarding screen) and Phase 4 (Vendor login = OTP, no password field/form).

- **UPI QR / payment reference storage — RESOLVED**: add fields to data-model.md — `User-Distributor` gets `upi_id` and `upi_qr_image_url` (the static QR/ID shown at delivery); `Payment` gets a `transaction_reference` field (free-text, distributor-entered — screenshot reference/UTR/whatever they note when manually marking a bill paid, since there's no gateway confirmation).
  - **Phase impact**: Phase 8 (`Delivery`+`Payment` work) — add these columns then.

- **Resident delivery-confirmation screen — RESOLVED**: mirrors the Distributor's flow — the Resident app shows the same **3 checkboxes** (quantity ok, expiry ok, quality ok) plus a **Submit/Confirm** button; checking and confirming on the resident's side is what finalizes delivery (matching/agreeing with the distributor's own marks, per the existing "rejection requires both sides' agreement" rule).
  - **Flow-doc impact**: `resident-flow.md` needs this screen added explicitly (likely under Home → Current Orders, as originally guessed).
  - **Phase impact**: Phase 8 — this is Resident-app work happening in the same phase as the Distributor's delivery-confirmation build, since both sides confirm the same `DeliveryLineItem` rows.

- **OrderCycle cutoff scheduling — RESOLVED (mostly)**: cutoff date/schedule is **set by Super Admin at society onboarding time** (this is exactly the existing `Society.cutoff_day_of_month` field in data-model.md) and **can be changed by Super Admin at any time** afterward — it's ongoing per-society config, not a one-time onboarding value. A scheduled job (`@nestjs/schedule`) reads each society's current `cutoff_day_of_month` to create/close `OrderCycle` rows; a Super Admin edit to that field takes effect from the next cycle. One detail still to confirm when we build Phase 1/3: whether an admin can change the cutoff for the **current, already-open** cycle (e.g. extend it), or only for future cycles — default plan is future-cycles-only, since changing an in-flight cutoff affects consolidated-demand timing.
  - **Flow-doc impact**: `superadmin-flow.md`'s Society Onboarding section should note the cutoff field is set there and editable later.
  - **Phase impact**: Phase 1 (Society onboarding form includes `cutoff_day_of_month`, plus an edit path), Phase 3 (scheduled job reads it to drive `OrderCycle` transitions).

## Phase sequence

**Phase 0 — Walking skeleton.** Docker Compose Postgres → Turborepo + pnpm workspace wiring → TypeORM datasource + first migration (`Society`, including its `pincode` field — still zero-FK) → NestJS API with Super Admin JWT+bcrypt login (simplest of the 4 auth flows — no self-signup, no forgot-password) → `Society` CRUD endpoint → `packages/shared-types` DTO consumed by → Next.js `/admin` login + Society create/list screen → API Dockerfile → CI (lint/typecheck/build/migrate/smoke test). Proves every layer of the toolchain cheaply before investing in breadth.

**Phase 0b — Expo/EAS smoke test (parallel to Phase 0).** Scaffold the Distributor Expo app shell with a login screen against the same admin-issued-credential pattern. De-risks Expo/EAS/dev-client config independently of business logic, ahead of the Resident/Vendor app work in Phases 2 and 4. App stays functionally idle until Phase 7.

**Phase 1 — Master-data admin CRUD (Super Admin web).** Full `Society` (with `pincode` and `cutoff_day_of_month`, both set at onboarding and editable anytime — onboarded manually, including converting `SocietyOnboardingRequest`s into real societies), `Flat` (bulk-create/import path), `ItemCategory`/`ItemVariant` catalog, **Vendor onboarding screen** (Super Admin reviews a `VendorSignupRequest` and directly creates/activates the `User-Vendor` account — no vendor-side password step), Distributor account creation, `DistributorSocietyAssignment`. New: **`SocietyOnboardingRequest` review queue** and **flat-mapping approval queue** (resident-initiated, see Resident-to-Flat binding above). Also scaffold (stubbed) the `Notification` entity/module and a Socket.io gateway shell. This is the actual root of the dependency graph — every mobile app needs this data to be real-testable.

**Phase 2 — Resident app + ordering.** Full self-signup sequence: pincode entry → serviceability check → onboarded-society dropdown → "request onboarding" sub-flow (if society not found, submits to Super Admin's Phase 1 queue) → basic details form → account created and logged in but **gated from cart/ordering until Super Admin approves the flat mapping**. Then: catalog browse/search/cart, `ResidentOrder`+`ResidentOrderLineItem` CRUD, edit-until-cutoff/lock, `OrderCycle` lifecycle, Expo push token registration, first real email integration (order-submitted, flat-mapping-approved).

**Phase 3 — Cutoff/consolidation engine.** Scheduled job transitioning `OrderCycle.status`, `ConsolidatedDemand` aggregate query, cutoff-approaching push reminders. Pure backend logic, hard prerequisite for Phase 4.

**Phase 4 — Vendor app + bidding.** Vendor onboarded in Phase 1 by Super Admin → logs in with mobile number + OTP (Msg91, first real OTP-as-login use); Live Bids screen reading `ConsolidatedDemand`; `Bid`+`BidLineItem` submit/edit; bidding-opened/deadline notifications; real Socket.io live-bid-status.

**Phase 5 — Bid award (Super Admin web).** Ranked bid view, manual override with `override_reason`, `BidAward` creation, won/lost/order-awarded notifications, Activity feed goes live.

**Phase 6 — Vendor packing & handoff.** Packing & Delivery tab, per-flat packaged checklist, privacy gating, "bulk shipment ready" notification to Distributor.

**Phase 7 — Distributor foundation + BulkReceipt.** Assigned-societies list, `BulkReceipt` confirmation against vendor's packing list, discrepancy flagging.

**Phase 8 — Per-flat delivery, billing, payment.** `Delivery`+`DeliveryLineItem`, OTP verification (delivery-confirmation OTP), matching 3-checkbox confirmation on **both** the Distributor app and the Resident app (quantity/expiry/quality + Submit), rejection marking, `Bill` computation, `Payment` (manual UPI mark-paid using the new `upi_id`/`upi_qr_image_url` on `User-Distributor` and `transaction_reference` on `Payment`).

**Phase 9 — Cancellation escalation.** `CancellationReport` CRUD across the three field roles, resolved by Super Admin.

**Phase 10 — Feedback.** Bid-wise/customer-wise capture and display — purely additive, safe to build last.

**Phase 11 — Notification/Realtime completion.** Close any remaining rows in tech-stack.md's event catalog not wired incrementally.

**Phase 12 — Hardening.** Rate limiting, FK indexes, pagination, audit logging, error monitoring, accessibility pass.

**Phase 13 — Real hosting.** Vercel/EAS/Railway environments, secrets, EAS build profiles, store submission prep.

## Client-app build order (tied to backend unlocks, not arbitrary)

1. **Super Admin Web** — Phase 0/1, creates all master data every other app needs.
2. **Resident App** — Phase 2, unlocked once master data + OrderCycle/ResidentOrder backend exist.
3. **Vendor App** — Phase 4, unlocked once real `ConsolidatedDemand` exists from real resident orders (not hand-seeded fakes).
4. **Distributor App** — functionally last (Phase 7+), though its login shell is smoke-tested early in Phase 0b for tooling reasons only.

## Cross-cutting plumbing: build thin early, wire real integrations just-in-time

Build the `Notification` entity + a generic `NotificationsService.notify(event, payload)` interface in Phase 1 (stable, simple write-shape every later phase calls into) — but don't integrate real email/push/SMS providers until each phase's first real trigger event: email/push with Phase 2 (also first Msg91 OTP use, for signup verification), more push with Phase 4, more Msg91 OTP with Phase 8 (delivery confirmation). Same for Realtime: stand up the authenticated Socket.io gateway shell in Phase 1, start emitting real events only at Phase 4 (live bid status) and Phase 5 (Activity feed).

## Next step on approval

Persist this plan into the repo as `docs/build-plan.md` (verbatim, as the durable reference for implementation phases) before any scaffolding/coding begins.

## Verification approach

Phase 0 itself is the acceptance test for the toolchain: if Docker Compose Postgres + migration + JWT login + Society CRUD + shared-types + Next.js screen + Dockerfile + CI all work end-to-end, every later phase is additive within a proven skeleton rather than a fresh toolchain risk. Each subsequent phase should be verified by actually running the relevant app(s) against the API and exercising the real flow (e.g. Phase 2: sign up a resident, add items, confirm the order locks at cutoff) rather than unit tests alone — per the `/verify` skill.

## Critical files (first to be created, in Phase 0)

- `docker-compose.yml` — Postgres for local dev
- `turbo.json` — Turborepo pipeline config
- `apps/api/` — NestJS scaffold, TypeORM datasource, `src/auth/` module
- `packages/shared-types/src/` — hand-authored DTO source of truth
- `apps/web/src/app/admin/` — Phase 0/1 Super Admin screens
- `apps/vendor-app/` — needs to be scaffolded (folder doesn't exist yet, per the earlier vendor-is-mobile decision)
