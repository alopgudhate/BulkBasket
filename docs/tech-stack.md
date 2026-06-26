# Tech Stack (MVP)

Goal: build on a relational data model that matches [data-model.md](data-model.md) (Society → Flat → Order → Bid → Vendor → Delivery → Bill is inherently relational, so this isn't a NoSQL-shaped problem), while prioritizing **low-pain migration at scale** over saving a few weeks of MVP build time — every backend choice below is standard/portable rather than tied to a specific vendor's proprietary features.

## Architecture Diagram

```mermaid
flowchart LR
    RES[Resident App]
    DIST[Distributor App]
    VEND[Vendor Web]
    ADMIN[Super Admin Web]

    API[[Node API]]
    PG[(Postgres)]

    SMS[Msg91]
    PUSH[Expo Push]

    RES --> API
    DIST --> API
    VEND --> API
    ADMIN --> API

    API --> PG
    API --> SMS
    API --> PUSH
    DIST -.->|shows UPI QR, marks paid manually| RES
```

**What each block is:**

| Block | Tech |
|---|---|
| Resident App, Distributor App | React Native (Expo) |
| Vendor Web, Super Admin Web | Next.js, role-gated routes |
| Node API | NestJS, Dockerized, owns Auth (JWT) + Realtime (Socket.io / Postgres `LISTEN-NOTIFY`) |
| Postgres | Plain SQL, no vendor-specific extensions |
| Msg91 | OTP for resident/vendor/distributor login & delivery confirmation |
| Expo Push | Cutoff reminders, bid-result, delivery-status notifications |
| Payment | No gateway — distributor shows a static UPI QR/ID, resident pays directly bank-to-bank, distributor manually marks the bill as paid in-app |

**Flow summary**: all four clients talk only to the Node API — never directly to Postgres or any external service. The API is the single place where business rules live (bill computed only after rejection-marking, lowest bid wins unless Super Admin overrides, etc.), so nothing is duplicated across the four client apps.

## Mobile — Resident + Distributor apps

**React Native via Expo (managed workflow)**

- One codebase, ships to both iOS and Android.
- EAS handles builds/signing without needing local Xcode/Android Studio setup.
- Good first-class support for push notifications, OTP-style flows, and camera (useful later for delivery proof).
- Two separate Expo apps (Resident, Distributor) rather than one app with role-switching — they have very different navs and a resident should never accidentally see distributor screens.

## Web — Vendor + Super Admin

**Next.js (single app, role-gated routing)**

- One deployable web app with two route groups (`/vendor/*`, `/admin/*`), gated by role on login — avoids standing up two separate web projects for MVP.
- Vendor's bidding screens (many numeric line items) and Super Admin's onboarding forms are both naturally desktop/form-heavy — web is the right fit, as already decided.

## Backend + Database

**Node.js + NestJS (TypeScript) API, on plain Postgres**

- A real API layer you own and control — not vendor-specific serverless functions or auto-generated APIs. NestJS's module/service structure maps directly to the entities in [data-model.md](data-model.md), and is easy for a team to extend as the app grows.
- **Database**: plain Postgres, using only vanilla features (tables, indexes, standard SQL) — no vendor-specific extensions or patterns baked into the schema. It can be hosted anywhere (Supabase Postgres-only mode, Neon, Railway, or AWS RDS later) — since it's just a connection string, switching hosts is a non-event, not a migration.
- **Auth**: implemented in the Node backend (JWT + bcrypt), not delegated to a vendor's auth service. This keeps the four distinct role-based login flows already decided — Resident self-signup, Vendor request-then-verify, Distributor/Super Admin admin-issued credentials with no forgot-password — fully under your own code.
- **Realtime** (live bid status for Vendor, live Activity feed for Super Admin): Postgres `LISTEN/NOTIFY` or Socket.io from the Node server — same effect as a vendor realtime service, zero lock-in.
- **Containerized with Docker** from day one. Deploy to Railway/Render for MVP; moving the same container to AWS/GCP/Azure later is a redeploy, not a rewrite.
- Trade-off: costs roughly 1-2 extra weeks of MVP build time versus a backend-as-a-service approach (writing your own auth/API instead of getting it for free), in exchange for having no vendor-specific code to migrate away from later.

## Payments

**Manual UPI — no payment gateway, for MVP**

- Distributor shows a static UPI QR code/ID at delivery; resident pays directly bank-to-bank via their own UPI app (GPay/PhonePe/etc.).
- Distributor then manually marks the bill as `paid` in-app — there's no automatic transaction confirmation, so this relies on the distributor visually verifying the payment went through.
- Trade-off: zero integration cost and no per-transaction gateway fees, at the cost of no automatic payment-status sync and more reliance on the distributor's diligence/honesty at reconciliation. A gateway (Razorpay/Cashfree, UPI intent flow) is the natural upgrade path later if manual reconciliation becomes error-prone at scale.

## Notifications

- **SMS/OTP**: Msg91 — used for all OTP needs (resident login/signup, vendor login, distributor delivery-OTP). One provider for everything, no separate email/SMTP layer.
- **Email**: dropped for MVP. Vendor onboarding already involves a manual phone reach-out for verification, so a written email confirmation isn't load-bearing — SMS covers it.
- **Push**: Expo push notifications (free, built into the Expo stack) — for cutoff-date reminders, bid-result notices, and delivery-status updates.

## Hosting

- **Web (Next.js)**: Vercel.
- **Mobile builds**: Expo EAS Build + EAS Submit.
- **Backend (Node/NestJS, Dockerized)**: Railway or Render for MVP — portable to AWS/GCP/Azure later without rewriting anything, since it's just a container talking to Postgres.

## Why this combination

- Every backend piece is standard Node/Postgres — no proprietary vendor APIs, vendor-specific Auth model, or vendor-specific Realtime channels baked into the code. The hosting providers (Railway/Render/Vercel) are interchangeable infrastructure, not architectural dependencies.
- Mobile (Expo/React Native) and Web (Next.js) were already portable framework choices — the lock-in risk was entirely on the backend side, which this addresses directly.
- Every choice still maps to a concrete need already identified in the role docs (OTP flows, live bid updates, role-gated dashboards, UPI payment-at-delivery) — portability isn't traded against functionality, just against a few extra weeks of MVP build time.