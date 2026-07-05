# BulkBasket

Bulk-buying grocery app: residents in a building consolidate their monthly grocery lists, vendors bid on the consolidated order, the winning vendor delivers in bulk, and a distributor handles last-mile delivery to individual flats.

## Roles

- [Resident / Customer](docs/resident-flow.md) — mobile app
- [Vendor](docs/vendor-flow.md) — mobile app
- [Distributor](docs/distributor-flow.md) — mobile app
- [Super Admin](docs/superadmin-flow.md) — web

See also: [Data Model](docs/data-model.md), [Tech Stack](docs/tech-stack.md), [Build Plan](docs/build-plan.md)

## Repo Structure

Monorepo (pnpm workspaces):

```
apps/
  resident-app/      Expo React Native
  distributor-app/   Expo React Native
  vendor-app/         Expo React Native
  web/                Next.js (/admin/*)
  api/                NestJS
packages/
  shared-types/      TS interfaces/DTOs shared between api and clients
  config/            shared eslint/tsconfig
docs/                this documentation
```

## Core Flow

1. Residents add grocery items to a monthly list via mobile app, before a cutoff date.
2. Individual flat lists are consolidated into a building-level demand sheet.
3. After cutoff, vendors bid on the consolidated order.
4. Winning vendor (lowest cost) is selected.
5. Vendor pre-packages items per flat, then delivers the packed bundles in bulk to the building office.
6. Distributor confirms receipt of the bulk shipment from the vendor.
7. Distributor does per-flat delivery: OTP confirmation, 3 checkboxes (quantity, expiry, quality), in-app payment collection.
8. Items rejected at delivery (failed quality checkbox, agreed by both distributor and customer) are excluded from the final bill — distributor marks them in-app, and the adjusted bill is what gets charged. No upfront/commitment payment for MVP; payment happens only after the final bill is computed at delivery.
9. Cancellations are escalated — vendor and customer are both contacted to determine the reason.

## MVP Decisions (resolved)

- **Item catalog**: stored and maintained in the DB. Hierarchy is Category → generic item (e.g. "Rice") → variant (e.g. Basmati, Indrayani). Units are predefined per item; resident only enters quantity.
- **Rejected items**: open-ended (no cap) for MVP — resident can reject any item at delivery as long as the distributor agrees. A cap may be added later if abuse becomes a problem.
- **Payment timing**: no commitment/part-payment for MVP — full payment happens at delivery against the final (post-rejection) bill. Part-payment-at-commitment is a planned v2 feature once volume justifies it.
- **Vendor non-fulfillment**: handled manually by Super Admin (no automated fallback-to-next-bidder for MVP).
- **Distributor↔society assignment**: manual, done by Super Admin.
- **Pre-cutoff list editing**: resident's list is fully editable (add/remove items) up until the cutoff date/time, then locked.
- **Local building point of contact**: the Distributor covers this role for MVP — no separate building-level admin role.
- **Vendor scoring**: repeated quality/delivery issues should be factored in by Super Admin when assigning future winning bids. Bid assignment is manual/flexible — Super Admin can award the win to any vendor of their choice, not strictly the lowest bidder.
- **Multi-vendor splitting**: out of scope for MVP — always exactly one winning vendor per building order.
- **Resident identity**: one user account per flat (not per individual resident), which can be logged into multiple devices/phones simultaneously.
- **Tax/invoicing (GST-compliant)**: deferred, out of scope for MVP.
- **Notifications**: three channels — email, push (Expo), and in-app (stored, per-user records) — fanned out by a single Notification Service module in the Node API per business event. Reverses the earlier MVP call to drop email; see the event catalog in [tech-stack.md](docs/tech-stack.md#notifications).

- **Bidding mechanics**: vendors bid per item; the vendor whose summed total across all items is lowest wins the consolidated order (subject to Super Admin's flexible override per the vendor-scoring decision above).

## Open Questions (still unresolved)

None remaining from this round of analysis — all MVP-blocking gaps are resolved.
