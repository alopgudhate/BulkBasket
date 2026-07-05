# Resident / Customer App (Mobile)

1. **Login**
2. **Home**
   - Search & filter (item catalog)
   - "Days remaining to close the order" — countdown to the building-level cutoff date
   - Item Listing and Selection
   - Cart, Instamart/Amazon-style
   - Current Orders
3. **Order History**
4. **Feedback**

## Notifications

- Cutoff approaching, order not yet submitted — push + in-app.
- Order submitted (confirmation) — in-app + email.
- Order awarded to a vendor — in-app + email.
- Delivery completed / bill computed — in-app + email.
- Item(s) rejected at delivery, bill adjusted — in-app + email.
- Payment marked paid — in-app + email.
- Cancellation raised / resolved — in-app (+ email once resolved).
- Feedback request, post-delivery — in-app.
- Delivery OTP stays SMS (Msg91), not email/push.
- See the full cross-role event catalog in [tech-stack.md](tech-stack.md#notifications).

## Notes

- Mirrors a familiar e-commerce UX (search/cart/listing) so residents need no learning curve.
- The cutoff countdown reinforces the consolidation deadline central to the bidding model.
- The cart/checkout step submits into the flat's monthly order, which feeds the building's consolidated demand sheet.
- Open question: does the resident see/lock a price at this stage, or only after the vendor bidding/selection completes?
