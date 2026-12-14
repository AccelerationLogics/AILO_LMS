# @ca/auth access decision checkpoint

`checkAccess(repository, userId, resource, now)` is a server-only domain decision. The repository must read course, lesson, quiz, enrolment and faculty assignments from trusted database state. The caller must derive `userId` from a verified Supabase session; it must never accept an identity supplied in a request body or query string.

The lesson and quiz course IDs are looked up by the repository. Active enrolment requires `revokedAt === null` and `validUntil === null || validUntil > now`. Published course metadata and published preview lesson pages may be public; notes, playback, progress, attempts and quizzes require membership.

This checkpoint is **not** `INTERFACE @ca/auth v1`: it does not issue sessions, verify phone OTP, enforce devices or view limits, sign notes, or mint VdoCipher tokens. The C1 schema request in `docs/coordination/REQUESTS.md` must land before those persistent endpoints can be finished. Replace the Wave 0 middleware cookie-presence stub only after real session verification is available.
