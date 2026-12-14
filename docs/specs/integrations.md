# Integrations v1 specification

Frappe behaviour source: `lms_live_class`, `lms_google_meet_settings`, notification handling in `lms/lms/utils.py`, and announcements in `lms/lms/api.py`. The CA implementation uses the current Next.js/TypeScript/Supabase stack. No EaseLMS code is imported.

Live-class link disclosure requires verified identity, active batch enrolment and the class opening window. Faculty may access only assigned batches. Announcements use batch targeting; delivery jobs need an idempotency key and retry state. Notification preferences gate each channel. Referral claims reject self-referrals and enforce reward rules transactionally. AI outputs stay in review until faculty approval.

`packages/integrations/src/live-class.ts` is the first tested domain checkpoint. Routes, storage adapters, notification providers, worker jobs, referrals and AI remain open.
