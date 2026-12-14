# @ca/integrations live-class checkpoint

`getMeetLink` returns a stored Meet URL only for an assigned faculty member or for an actively enrolled student inside the 15-minute-before-start through class-end window. The caller must derive actor identity and role from a verified server session. Browser-provided actor details are never trusted.

This is **not** the full C5 interface. Persisted API routes, class recording, announcement targeting, in-app/email/WhatsApp/push delivery, preferences, referrals, retry/idempotency jobs, and AI drafts remain open. The live-class RLS policy must also be verified with G5's PostgreSQL suite.
