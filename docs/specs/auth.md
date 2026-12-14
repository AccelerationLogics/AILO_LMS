# Auth and access v1 specification

Implementation checkpoint: `packages/auth/src/access.ts` now exports a tested, repository-backed `checkAccess` decision for course, batch, lesson, quiz, notes, playback, and progress. It derives lesson and quiz ownership from stored records and checks enrolment expiry/revocation. This does not yet authenticate a session or implement OTP, device limits, signed resources, or playback grants.

## Frappe behaviour to port

Frappe LMS `lms/lms/permissions.py` allows published course metadata, limits private course content to members or authors, and keeps progress and watch records scoped to their learner. `course_lesson.py:save_progress` resolves the lesson's stored course before checking membership and rejects a mismatched client course ID. We keep those rules. Our `valid_until`, device and view-limit checks are stricter additions. Student lesson reads depend on C1 RLS; the API must repeat authorization before issuing a signed resource or playback token.

`lms/auth.py` is an endpoint allowlist for Frappe website users. It is not an OTP or device protocol; we do not translate its path list. Our Next routes must authenticate a signed Supabase user token and authorize each resource. The Wave 0 cookie-presence middleware stub is not proof of authentication and must be replaced after the C2 interface is implemented.

Frappe `api.py` uses `ignore_permissions=True` for calendar writes, member creation and edits, role management, batch deletion, tag and route metadata, communications, and event cleanup. Progress creation in `course_lesson.py` uses it after a membership and lesson-lock check. None of these bypasses is a general student permission. C2 only carries the progress behaviour: resolve the lesson server-side, check enrolment and validity, then write. Any service-role call must use an operation-specific authorization check and test. Admin member and role operations belong to G4 with C2 server functions.

## Access decision

`checkAccess(userId, resource)` returns a decision with `allowed` and a stable reason. Resources are course, batch, lesson, quiz, notes, playback, progress, attempt, and student-owned record. Published course metadata and published preview lessons may be read without enrolment. Protected resources require an authenticated student with an active, unrevoked course or batch enrolment. Faculty access is restricted to assigned batches. Admin access is audited for sensitive actions. Server time decides `valid_until`; client time is never trusted. The lesson's course is looked up from the database; a caller-supplied course ID never grants access.

## Phone OTP

`requestOtp(phone)` and `verifyOtp(challengeId, code)` use a provider interface with a mock. The store holds only a keyed hash of the code and an expiry. Configurable defaults: 5-minute expiry, 5 verification attempts, 3 sends per 15 minutes, 60-second resend delay. A successful verification consumes the challenge atomically; replay fails. Rate limits apply to both IP and phone identity. Do not log codes or phone numbers. Session creation occurs only after verification; the provider cannot mint sessions.

## Devices and sessions

A login registers a server-derived, hashed device identifier. Maximum two unrevoked devices per student. One active session is stored per device; a new login on the same device replaces its prior session. The device registration transaction locks the student's devices to prevent concurrent third-device races. Admin reset revokes devices and sessions and writes `audit_log`. Device fingerprint alone never proves identity.

## Playback and notes

The playback endpoint checks active enrolment, lesson ownership, device session, and per-lesson view limit before calling VdoCipher. A view is counted when a new playback session is issued, with an idempotency key so retries do not double-count. The token is short-lived; the watermark payload contains the student's name and masked phone. Provider URLs and limits are configuration. The PDF notes endpoint checks the same ownership and returns a private signed URL expiring within minutes. Student A cannot request student B's storage path.

## Tests before implementation

Translate Frappe's membership, lesson-course and progress cases into C1's contracts. Add: anonymous and unenrolled access denial; expired/revoked enrolment; third-device race; admin reset; OTP expiry, attempts, rate limits and replay; playback view limit and token idempotency; another student's PDF path denial; all route roles (anon, student, unenrolled student, faculty, admin). Provider calls use mocks in CI.

## Contract dependencies

C1's v0 schema has `devices`, `enrollments`, `watch_events`, and `audit_log`. The additive data fields requested in `REQUESTS.md` are needed to persist active device sessions and count playback grants safely. OTP challenges and rate limits can use a Redis adapter with a mock until that interface is wired.
