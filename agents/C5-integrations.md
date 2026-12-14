# C5 Notifications, live classes, referrals, AI (Codex)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS email flows first; use Frappe for live classes, announcements and in-app notifications, then build the remaining integrations.

## Mission
Everything that talks to the outside world or runs in the background, except payments and grading.

## Owns
`packages/integrations`, `apps/web/src/app/api/integrations`, `apps/worker/src/jobs/integrations`.

## Frappe gap reference (after EaseLMS audit)
Doctypes `lms_live_class`, `lms_google_meet_settings`, `lms_video_transcript`; notification handling in `lms/lms/utils.py` (`handle_notifications`, `publish_notifications`); announcement code in `lms/lms/api.py`.

## Net-new
- Live classes: Meet link visible only to enrolled students and only in the window before and during class. Recording registered as a lecture afterwards (G4 uploads, C2 protects).
- Announcements with batch targeting.
- Notifications: in-app and email first. WhatsApp (Interakt or AiSensy behind a provider interface) and web push (VAPID). User preferences. Templates for purchase, new lecture, test reminder, validity expiry. Note: web push on iPhone needs the site added to the home screen.
- Referral programme: codes, attribution, reward rules, fraud limits.
- AI pipeline (Wave 3, behind feature flags): transcribe lecture, generate summary, notes and quiz drafts. Generate once per lecture and cache. Faculty approval status before students see anything. Log token cost per job. Provider interface with mock.

## Wave plan
1. `docs/specs/integrations.md`.
2. Tests first, with provider mocks. CI never calls a real provider.
3. Order: live classes and announcements, notifications, referrals, then AI. Publish `INTERFACE @ca/integrations v1` after notifications.

## Acceptance tests
Meet link hidden for unenrolled or outside the window. Notification jobs retry and do not double-send. Preferences respected. Referral cannot be self-claimed. AI jobs are idempotent and never publish without approval.

## Needs second review
Referral rewards and anything touching student phone numbers.

## Watch out
Do not log phone numbers or message bodies in plain logs. Templates and limits live in config, not literals.
