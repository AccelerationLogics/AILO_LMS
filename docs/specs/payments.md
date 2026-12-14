# Payments v1 specification

Frappe references: `lms/lms/payments.py`, `lms/lms/utils.py:get_order_summary` and `apply_gst`, and the payment/coupon tests listed in `agents/C3-payments.md`. The CA implementation uses the current Postgres contracts and server-selected Razorpay settings. No EaseLMS code is used.

## Order states

The server reads the course/batch price and coupon state. It computes amount and GST in integer paise. A client-provided amount, discount, or tax rate is ignored. The Razorpay order and local `orders` row are created as one coherent operation with a retryable idempotency key. Only a verified captured-payment webhook may transition `created` to `paid` and create an enrolment. `failed` never grants access. Repeated or out-of-order events cannot duplicate an enrolment or redemption. A refund is admin-only, revokes access, and writes `audit_log`.

## Coupons and GST

Coupon checks include enabled, expiry, product scope, percentage/fixed value, and usage limit. Quote-time validation is repeated under a transaction lock at redemption so concurrent checkouts cannot exceed the limit. GST rate and institute place of supply are configuration; the server compares buyer state to choose CGST/SGST or IGST. Sequential invoice numbers are allocated under a database lock per financial year. The invoice PDF is private and served by a short-lived signed URL.

## Current checkpoint

`packages/payments/src/quote.ts` implements only server-derived quote calculation and tests. Gateway, webhook, enrolment, refund, invoice, and route work remain open.
