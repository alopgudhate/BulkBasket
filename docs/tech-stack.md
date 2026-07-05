# Tech Stack (MVP)

Goal: build on a relational data model that matches [data-model.md](data-model.md) (Society → Flat → Order → Bid → Vendor → Delivery → Bill is inherently relational, so this isn't a NoSQL-shaped problem), while prioritizing **low-pain migration at scale** over saving a few weeks of MVP build time — every backend choice below is standard/portable rather than tied to a specific vendor's proprietary features.

## Architecture Diagram

```mermaid
flowchart LR
    RES[Resident App]
    DIST[Distributor App]
    VEND[Vendor App]
    ADMIN[Super Admin Web]

    API[[Node API]]
    NOTIF[[Notification Service]]
    PG[(Postgres)]

    SMS[Msg91]
    EMAIL[SMTP / Email Provider]
    PUSH[Expo Push]

    RES --> API
    DIST --> API
    VEND --> API
    ADMIN --> API

    API --> PG
    API --> NOTIF
    NOTIF --> SMS
    NOTIF --> EMAIL
    NOTIF --> PUSH
    NOTIF -.->|in-app notification records| PG
    DIST -.->|shows UPI QR, marks paid manually| RES
```

**What each block is:**

| Block | Tech |
|---|---|
| Resident App, Distributor App, Vendor App | React Native (Expo) |
| Super Admin Web | Next.js |
| Node API | NestJS, Dockerized, owns Auth (JWT) + Realtime (Socket.io / Postgres `LISTEN-NOTIFY`) |
| Notification Service | NestJS module within the same API (not a separate deployable) — fans out one event to email/push/in-app |
| Postgres | Plain SQL, no vendor-specific extensions |
| Msg91 | OTP for resident/vendor/distributor login & delivery confirmation |
| SMTP / Email Provider | Event-driven email notifications (see [Notifications](#notifications)) |
| Expo Push | Cutoff reminders, bid-result, delivery-status notifications |
| Payment | No gateway — distributor shows a static UPI QR/ID, resident pays directly bank-to-bank, distributor manually marks the bill as paid in-app |

**Flow summary**: all four clients talk only to the Node API — never directly to Postgres or any external service. The API is the single place where business rules live (bill computed only after rejection-marking, lowest bid wins unless Super Admin overrides, etc.), so nothing is duplicated across the four client apps. The Notification Service is a module inside that same API (not a separate microservice) — when a business event fires (order awarded, delivery completed, etc.) it decides which channels (email/push/in-app) apply and fans out accordingly.

## Mobile — Resident + Distributor + Vendor apps

**React Native via Expo (managed workflow)**

- One codebase, ships to both iOS and Android.
- EAS handles builds/signing without needing local Xcode/Android Studio setup.
- Good first-class support for push notifications, OTP-style flows, and camera (useful later for delivery proof).
- Three separate Expo apps (Resident, Distributor, Vendor) rather than one app with role-switching — they have very different navs and a user should never accidentally see another role's screens.

## Web — Super Admin

**Next.js (single app, single role)**

- One deployable web app with an `/admin/*` route group.
- Super Admin's onboarding forms are naturally desktop/form-heavy — web is the right fit, as already decided.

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

Three channels, fanned out by a single **Notification Service** module in the Node API — one business event (e.g. "bid awarded") can trigger email + push + in-app together, so no client re-implements this logic.

- **SMS/OTP**: Msg91 — OTP only (resident login/signup, vendor login, distributor delivery-OTP). Unchanged.
- **Email**: reinstated for MVP (previously dropped) — used for the event catalog below. Provider TBD (SMTP or a transactional email API such as SES/Postmark/SendGrid); NestJS module stays provider-agnostic behind an interface.
- **Push**: Expo push notifications (free, built into the Expo stack) — time-sensitive/mobile-relevant events (cutoff reminders, bid results, delivery status).
- **In-app**: a stored `Notification` record per user (see [data-model.md](data-model.md#notification)), surfaced as a notification list/bell in each app — the record of truth even when push/email delivery fails or is disabled.

### Event catalog (who gets notified, on what)

| Event | Resident | Vendor | Distributor | Super Admin |
|---|---|---|---|---|
| Cutoff approaching (order not yet submitted) | Push, in-app | | | |
| Order submitted (confirmation) | In-app, email | | | |
| Bidding opened for a cycle | | Push, in-app, email | | |
| Bid submission deadline approaching | | Push, in-app | | |
| Bid awarded — won | | Push, in-app, email | | |
| Bid awarded — lost | | In-app, email | | |
| Order awarded (vendor selected for the building) | In-app, email | | | |
| Vendor signup request received | | Email (ack) | | In-app, email |
| Vendor signup verified/activated | | Push, in-app, email | | |
| New society assigned | | | Push, in-app, email | |
| Bulk shipment ready for receipt confirmation | | | Push, in-app | |
| Bulk receipt discrepancy flagged | | | | In-app, email |
| Delivery completed / bill computed | In-app, email | | | |
| Item(s) rejected at delivery (bill adjusted) | In-app, email | | | |
| Payment marked paid | In-app, email | | | |
| Cancellation raised (escalation) | In-app | In-app, email | In-app | In-app, email |
| Cancellation resolved | In-app, email | In-app, email | In-app | |
| Feedback request (post-delivery) | In-app | | | |
| Feedback received | | In-app | | |

Delivery OTPs stay on SMS (Msg91), not email/push — unchanged from today.

## Hosting

- **Web (Next.js)**: Vercel.
- **Mobile builds**: Expo EAS Build + EAS Submit.
- **Backend (Node/NestJS, Dockerized)**: Railway or Render for MVP — portable to AWS/GCP/Azure later without rewriting anything, since it's just a container talking to Postgres.

## Why this combination

- Every backend piece is standard Node/Postgres — no proprietary vendor APIs, vendor-specific Auth model, or vendor-specific Realtime channels baked into the code. The hosting providers (Railway/Render/Vercel) are interchangeable infrastructure, not architectural dependencies.
- Mobile (Expo/React Native) and Web (Next.js) were already portable framework choices — the lock-in risk was entirely on the backend side, which this addresses directly.
- Every choice still maps to a concrete need already identified in the role docs (OTP flows, live bid updates, role-gated dashboards, UPI payment-at-delivery) — portability isn't traded against functionality, just against a few extra weeks of MVP build time.