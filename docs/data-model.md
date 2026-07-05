# Data Model (MVP)

Based on the decisions in [README.md](../README.md). Relational (Postgres-shaped) — the domain is inherently relational (Society → Flat → Order → Bid → Vendor → Delivery → Bill).

## Entities

### Society / Building
- `id`, `name`, `address`, `cutoff_day_of_month` (or per-cycle override), `status` (active/inactive)
- Onboarded by Super Admin.

### Flat
- `id`, `society_id` (FK), `flat_number`, `status`
- One **Resident** user account per flat (not per individual person).

### User — Resident
- `id`, `flat_id` (FK, 1:1), `phone`, `email`, `password_hash`
- Can be logged in on multiple devices simultaneously — no device/session limit.

### User — Vendor
- `id`, `name`, `mobile`, `email`, `password_hash`, `status` (`signup_requested` / `verified` / `active` / `rejected`)
- `VendorSignupRequest`: `id`, `mobile`, `email`, `requested_at`, `status` — created on sign-up request, manually verified before a real Vendor account is activated.

### User — Distributor
- `id`, `name`, `mobile`, `password_hash` (credentials issued by team, no self-signup, no forgot-password)

### User — Super Admin
- `id`, `username`, `password_hash` (credentials issued, no forgot-password)

### DistributorSocietyAssignment
- `id`, `distributor_id` (FK), `society_id` (FK), `assigned_by` (Super Admin user id), `assigned_at`
- Manual assignment, many-to-many (a distributor can cover multiple societies).

### Catalog: ItemCategory
- `id`, `name` (e.g. "Rice", "Dal", "Oil") — the generic item grouping.

### Catalog: ItemVariant
- `id`, `category_id` (FK), `name` (e.g. "Basmati", "Indrayani"), `unit` (predefined, e.g. "kg", "litre")
- Resident selects a variant and only enters quantity — unit is fixed per variant.

### OrderCycle
- `id`, `society_id` (FK), `cycle_month` (e.g. 2026-07), `cutoff_at` (datetime), `status` (`open` / `closed_for_orders` / `bidding` / `awarded` / `fulfilled`)
- One per society per month.

### ResidentOrder
- `id`, `flat_id` (FK), `order_cycle_id` (FK), `status` (`draft` / `submitted`), `submitted_at`
- Fully editable (add/remove line items) until `order_cycle.cutoff_at`, then locked.

### ResidentOrderLineItem
- `id`, `resident_order_id` (FK), `item_variant_id` (FK), `quantity`

### ConsolidatedDemand
- Not a stored table — a derived aggregate: `SUM(quantity)` grouped by `(order_cycle_id, item_variant_id)` across all submitted `ResidentOrder`s in that cycle. Computed when cutoff closes and bidding opens.

### Bid
- `id`, `order_cycle_id` (FK), `vendor_id` (FK), `status` (`in_progress` / `submitted` / `won` / `lost`), `submitted_at`, `total_amount` (sum of line items)

### BidLineItem
- `id`, `bid_id` (FK), `item_variant_id` (FK), `quantity` (= consolidated demand at bid time), `unit_price`, `line_total`
- Per-item bidding, as decided — vendor prices each item individually.

### BidAward
- `id`, `order_cycle_id` (FK), `vendor_id` (FK, winner), `awarded_by` (Super Admin user id), `awarded_at`, `is_lowest_bid` (bool), `override_reason` (nullable)
- Default is lowest summed total wins, but Super Admin can award to any vendor — `override_reason` captures why when it's not the lowest bid (e.g. past quality issues with the lowest bidder).

### BulkReceipt
- `id`, `order_cycle_id` (FK), `society_id` (FK), `distributor_id` (FK), `vendor_id` (FK), `received_at`, `status` (`confirmed` / `discrepancy_flagged`), `notes`
- Distributor confirms receipt of the bulk packed shipment from the vendor at the building office, against the vendor's packing list.

### Delivery (per flat, per cycle)
- `id`, `resident_order_id` (FK), `distributor_id` (FK), `status` (`pending` / `otp_verified` / `delivered` / `cancelled`), `otp_verified_at`

### DeliveryLineItem
- `id`, `delivery_id` (FK), `item_variant_id` (FK), `ordered_qty`, `quantity_ok` (bool), `expiry_ok` (bool), `quality_ok` (bool), `rejected` (bool), `rejection_confirmed_by_distributor` (bool)
- A line is excluded from the final bill if `rejected = true` (requires both resident and distributor agreement, per MVP decision — no cap on count).

### Bill
- `id`, `delivery_id` (FK), `resident_order_id` (FK), `total_amount` (computed from non-rejected `DeliveryLineItem`s), `computed_at`, `payment_status` (`pending` / `paid`)
- Computed only after delivery + rejection-marking is complete — no upfront/commitment payment for MVP.

### Payment
- `id`, `bill_id` (FK), `amount`, `method` (cash/UPI logged in-app), `paid_at`, `status`

### CancellationReport
- `id`, `resident_order_id` (FK, nullable) or `delivery_id` (FK, nullable), `raised_by` (resident/vendor/distributor), `vendor_reason`, `customer_reason`, `resolution`, `created_at`
- Captures the "call both parties" escalation flow for cancellations.

### Feedback
- `id`, `type` (`bid` / `customer`), `bid_id` (FK, nullable), `resident_order_id` (FK, nullable), `vendor_id` (FK), `rating`, `comment`, `created_at`

### Notification
- `id`, `user_id` (FK, polymorphic across Resident/Vendor/Distributor/Super Admin), `event_type` (e.g. `cutoff_reminder`, `bid_awarded`, `delivery_completed` — see catalog in [tech-stack.md](tech-stack.md#notifications)), `channel` (`email` / `push` / `in_app`), `related_entity_type`, `related_entity_id`, `subject`, `body`, `status` (`pending` / `sent` / `failed`), `read_at` (nullable, in-app only), `created_at`, `sent_at`
- One row per channel per event per user — e.g. "bid awarded" for a vendor produces separate `push` and `in_app` rows so each channel's delivery/read status is tracked independently. The `in_app` row is what backs each app's notification list/bell.

## Key relationships at a glance

```mermaid
erDiagram
    SOCIETY ||--o{ FLAT : has
    SOCIETY ||--o{ ORDER_CYCLE : runs
    FLAT ||--|| RESIDENT_USER : "owned by"
    SOCIETY ||--o{ DISTRIBUTOR_SOCIETY_ASSIGNMENT : "covered via"
    DISTRIBUTOR ||--o{ DISTRIBUTOR_SOCIETY_ASSIGNMENT : assigned

    ITEM_CATEGORY ||--o{ ITEM_VARIANT : groups

    FLAT ||--o{ RESIDENT_ORDER : places
    ORDER_CYCLE ||--o{ RESIDENT_ORDER : contains
    RESIDENT_ORDER ||--o{ RESIDENT_ORDER_LINE_ITEM : contains
    ITEM_VARIANT ||--o{ RESIDENT_ORDER_LINE_ITEM : "selected as"

    ORDER_CYCLE ||--o{ BID : receives
    VENDOR ||--o{ BID : submits
    BID ||--o{ BID_LINE_ITEM : contains
    ITEM_VARIANT ||--o{ BID_LINE_ITEM : "priced in"

    ORDER_CYCLE ||--|| BID_AWARD : "resolves to"
    VENDOR ||--o{ BID_AWARD : wins

    ORDER_CYCLE ||--|| BULK_RECEIPT : has
    DISTRIBUTOR ||--o{ BULK_RECEIPT : confirms
    VENDOR ||--o{ BULK_RECEIPT : delivers

    RESIDENT_ORDER ||--|| DELIVERY : "fulfilled by"
    DISTRIBUTOR ||--o{ DELIVERY : performs
    DELIVERY ||--o{ DELIVERY_LINE_ITEM : contains
    ITEM_VARIANT ||--o{ DELIVERY_LINE_ITEM : "delivered as"

    DELIVERY ||--|| BILL : generates
    BILL ||--|| PAYMENT : "settled by"

    VENDOR ||--o{ VENDOR_SIGNUP_REQUEST : "originates from"
    RESIDENT_ORDER ||--o{ CANCELLATION_REPORT : "may raise"
    DELIVERY ||--o{ CANCELLATION_REPORT : "may raise"
    BID ||--o{ FEEDBACK : "rated via"
    VENDOR ||--o{ FEEDBACK : receives

    RESIDENT_USER ||--o{ NOTIFICATION : receives
    VENDOR ||--o{ NOTIFICATION : receives
    DISTRIBUTOR ||--o{ NOTIFICATION : receives
```

Plain-text summary, in case Mermaid isn't rendering in your viewer:

```
Society 1──* Flat 1──1 ResidentUser
Society 1──* OrderCycle
Flat + OrderCycle ──* ResidentOrder ──* ResidentOrderLineItem ──1 ItemVariant ──1 ItemCategory
OrderCycle ──* Bid (per Vendor) ──* BidLineItem ──1 ItemVariant
OrderCycle 1──1 BidAward ──1 Vendor (winner)
OrderCycle + Society ──1 BulkReceipt (Vendor → Distributor handoff)
ResidentOrder 1──1 Delivery ──* DeliveryLineItem ──1 ItemVariant
Delivery 1──1 Bill 1──1 Payment
Society *──* Distributor (via DistributorSocietyAssignment)
User (any role) 1──* Notification (one row per channel per event)
```

## Notes on scope deferred to v2

- No part-payment/commitment-fee tables yet (planned for v2 — would add a `CommitmentPayment` linked to `ResidentOrder` at submission time).
- No GST/tax invoice fields on `Bill` (deferred).
- No multi-vendor split per category — `BidAward` is always one vendor per `OrderCycle`.
- No vendor scoring table yet — Super Admin's award decisions are manual/judgment-based for MVP; a `VendorScore`/history table could formalize this later.