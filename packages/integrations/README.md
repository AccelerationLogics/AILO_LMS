# @ca/integrations live-class checkpoint

`getMeetLink` returns a stored Meet URL only for an assigned faculty member or for an actively enrolled student inside the 15-minute-before-start through class-end window. The caller must derive actor identity and role from a verified server session. Browser-provided actor details are never trusted.

`scheduleLiveClass` permits an admin or assigned faculty member to create a timed class with a Google Meet URL. `attachLiveClassRecording` requires the class to have ended and the linked lesson to contain a protected recording for that batch. These functions have focused tests; the repository and routes are not wired yet. G5's PostgreSQL run verified the Meet-link read window.

This is **not** the full C5 interface. Persisted API routes, recording upload, announcement targeting, in-app/email/WhatsApp/push delivery, preferences, referrals, retry/idempotency jobs, and AI drafts remain open.
