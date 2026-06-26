# Vendor App (Web)

**Bottom Navigation:** Live Bids, Order History, Packing & Delivery, Feedbacks

**Phase 2 (deferred):** Request to add items, suggested values for items/products from past bids.

## 1. Login / Sign-up Request

- Vendor enters mobile and email as a sign-up *request* — manually verified/reached-out-to before activation, not self-serve.
- Login via mobile or email + password.
- Forgot-password via OTP — SMS (Msg91 or "Wow Message") or Email (SMTP).

## 2. Bids Page

- Live and upcoming bids: end date, status (open, in progress, etc.), time left to submit, approx/estimated cost.
- Still editable via an edit icon.
- Clicking a bid card opens the Bid Details page.
- If a bid is open and the vendor has applied, it auto-updates to "in progress" status, with the last values from past bids pre-filled.

## 3. Order History

- Read-only past results.
- Payment status.
- Number of orders & items delivered — bid value vs. actual cost.

## 4. Packing & Delivery

- List of items to be packaged; vendor ticks off every customer's items as packaged.
- After clicking "packaged," vendor's responsibility ends — delivery confirmation (OTP, checkboxes, payment, cancellation handling) belongs to the **Distributor**, not the Vendor app.
- Vendor sees the flat's address and name only after that flat's items are packed (privacy gating).

## 5. Feedback

- Bid-wise and customer-wise.

## Notes

- Role boundary: vendor packages per-flat items and hands off the bulk packed shipment to the building office. All last-mile delivery confirmation (OTP, 3 checkboxes for quantity/expiry/quality, payment collection, cancellation escalation) is handled by the Distributor app — see [distributor-flow.md](distributor-flow.md).
