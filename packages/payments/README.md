# @ca/payments quote checkpoint

`quoteOrder` computes an integer-paise price from a server-side product repository, validates an optional coupon, and calculates configurable GST as CGST/SGST or IGST. A request cannot supply its own price or tax rate.

This is **not** the full payment interface. The coupon usage count is a quote-time check only; `createOrder` must lock or atomically reserve redemption capacity. Razorpay order creation, signature-verified and idempotent webhook processing, enrolment transactions, refunds, invoice numbering/PDF, and authenticated API routes remain open. Never grant access from a browser quote or checkout callback.
