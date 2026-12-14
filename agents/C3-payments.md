# C3 Payments, coupons, GST invoices (Codex)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS checkout and payment state first; use Frappe for Razorpay, GST and coupons. Do not treat Stripe or Flutterwave callbacks as Razorpay verification.

## Mission
Money in, access out, exactly once.

## Owns
`packages/payments`, `apps/web/src/app/api/payments`.

## Frappe gap reference (after EaseLMS audit)
`../../ref/frappe-lms/lms/lms/payments.py`, `get_order_summary` and `apply_gst` in `lms/lms/utils.py`, doctypes `lms_payment`, `lms_coupon`, `lms_coupon_item`, `lms_price`.
Tests to translate: `lms/tests/api/test_payments.py`, `lms/tests/security/test_payment_callback_verification.py`, `lms/tests/test_coupon_redemption.py`, `lms/tests/fixtures/razorpay.py`.
Known flaw: GST rate `0.18` and country `India` are literals in the reference. Make rate, place of supply and GSTIN rules configurable.

## Net-new
- Razorpay Orders API. Price computed on the server from course or batch price plus coupon plus GST. Never from the client.
- Webhook with signature verification and idempotency via `webhook_events` (unique provider event id).
- Enrolment granted in one transaction with the payment record.
- Refund path (admin initiated) that revokes access and writes `audit_log`.
- GST invoice PDF with sequential numbering per financial year, institute GSTIN, buyer GSTIN if given. Stored privately, served by signed URL.
- Provider interface with a mock for tests. CI never calls Razorpay.

## Wave plan
1. `docs/specs/payments.md`: states of an order, coupon rules, GST rules (CGST plus SGST versus IGST by place of supply), failure paths.
2. Tests first.
3. Implement. Publish `INTERFACE @ca/payments v1`: `createOrder`, `applyCoupon`, `handleWebhook`, `refund`, `getInvoice`.

## Acceptance tests
Duplicate webhook creates one enrolment. Bad signature rejected. Failed or cancelled payment grants nothing. Tampered amount ignored. Expired, over-limit or wrong-item coupon rejected. Refund revokes access. Invoice numbers are unique and sequential under concurrent payments.

## Needs second review
Everything here. Mark for Claude Code review.

## Watch out
Money as integer paise, never floats. Webhook handler must be safe to run twice and out of order.
