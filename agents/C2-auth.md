# C2 Auth and access control (Codex)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS auth, enrolment and progress code first; use Frappe for missing access behaviour. Keep the security acceptance tests below.

## Mission
Who may log in, from which device, and what they may open. This is the most security-critical backend package.

## Owns
`packages/auth`, `apps/web/src/app/api/auth`, `apps/web/src/app/api/access`, `apps/web/src/app/(auth)`.

## Frappe gap reference (after EaseLMS audit)
`../../ref/frappe-lms/lms/lms/permissions.py`, `lms/auth.py`, enrolment functions in `lms/lms/utils.py` and `lms/lms/api.py`, doctypes `lms_enrollment`, `lms_batch_enrollment`, `lms_course_progress`, `lms_video_watch_duration`. Look for every `ignore_permissions` use in `api.py` and write down what it bypasses and whether we need that behaviour.

## Net-new
- Phone OTP login via a provider interface (SMS or WhatsApp) with a mock provider. Expiry, attempt limit, resend limit, replay rejection.
- Two-device limit per account, one active session per device, admin device reset (server function for G4 to call).
- Enrolment validity (`valid_until`) and per-lecture view limits, enforced server-side.
- `checkAccess(userId, resource)` used by every other agent's routes.
- VdoCipher playback token endpoint (server only, short-lived) and the watermark payload (name, phone) for the player.
- Signed URLs for notes (expire in minutes).
- Rate limits on login and OTP.

## Wave plan
1. Spec in `docs/specs/auth.md`: the rules, the Frappe behaviour you are keeping, the `ignore_permissions` findings.
2. Tests first (Vitest plus DB harness).
3. Implement. Publish `INTERFACE @ca/auth v1` early with `checkAccess`, `registerDevice`, `issuePlaybackToken`, `verifyOtp`, `resetDevices` signatures, even before the internals are done.

## Acceptance tests (all must exist and pass)
Unenrolled student blocked at API. Expired enrolment blocked. Third device blocked, admin reset frees a slot. Replayed or expired OTP rejected. OTP and login rate limits trigger. View limit stops playback token issue. Student A cannot fetch student B's signed URL.

## Needs second review
Everything here. Request a read-only review from G5 and mark it for Claude Code review.

## Watch out
Do not put the service-role key in anything importable by browser code. No hardcoded provider URLs or limits: use config with defaults.
