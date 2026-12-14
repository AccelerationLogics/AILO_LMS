# @ca/auth access decision checkpoint

`checkAccess(repository, userId, resource, now)` is a server-only domain decision. The repository must read course, lesson, quiz, enrolment and faculty assignments from trusted database state. The caller must derive `userId` from a verified Supabase session; it must never accept an identity supplied in a request body or query string.

The lesson and quiz course IDs are looked up by the repository. Active enrolment requires `revokedAt === null` and `validUntil === null || validUntil > now`. Published course metadata and published preview lesson pages may be public; notes, playback, progress, attempts and quizzes require membership.

`issuePlaybackToken` now defines the protected video path: confirm enrolment, ask an atomic repository to reserve a view against the current device session and limit, then request a short-lived token from a provider interface. The C1 playback-grant and device-session fields are merged. The function has focused denial tests, but there is no database adapter, HTTP route or VdoCipher adapter yet.

This is **not** `INTERFACE @ca/auth v1`: session verification, phone OTP, persistent device/view-limit transactions, signed notes, and real video tokens remain open. Replace the Wave 0 middleware cookie-presence stub only after real session verification is available.
