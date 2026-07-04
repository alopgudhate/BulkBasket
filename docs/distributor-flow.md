# Distributor App (Mobile)

## 1. Delivery

- List of societies assigned to him.
- List of items to be delivered — he ticks off every customer's items as delivered.
- After ticking "packaged," the deliver-item action appears — he gets an OTP from the customer, or the customer clicks the "Received order" button.
- 3 checkboxes for the customer to confirm:
  1. Number of items
  2. Expiry date
  3. Satisfied with quality
- If any checkbox is left unticked, the bill is edited accordingly at the time of delivery.
- If the customer or vendor cancels the order: a call is made to both parties to ask if the vendor asked for direct payment, or what exactly the problem was — reason captured from both vendor and customer.
- He's shown the flat's address and name only after that order is packed.

## 2. Notifications

- New society assignment — push + in-app + email.
- Bulk shipment ready for receipt confirmation (vendor has delivered to the building office) — push + in-app.
- Cancellation escalation raised — in-app.
- Cancellation resolved — in-app.
- See the full cross-role event catalog in [tech-stack.md](tech-stack.md#notifications).

## Notes

- This is effectively the second stage of the hybrid delivery model: the vendor pre-packages per flat and hands off the bulk shipment to the building office; the distributor then carries out per-flat delivery, OTP/checkbox confirmation, and payment collection — see [vendor-flow.md](vendor-flow.md) and the core flow in [README.md](../README.md).
- Login is still assumed to follow the Super Admin pattern (credentials provided, no forgot-password) — not explicitly restated here, confirm if this should differ.
