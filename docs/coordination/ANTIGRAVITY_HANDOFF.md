# Antigravity: finish the Frappe-based LMS flow

Owner decision: port behaviour only from Frappe LMS into the existing Next.js, TypeScript and Supabase Turborepo. EaseLMS is optional reading for framework patterns; do not import its code. `MASTER_PLAN.md` and the relevant `agents/G2-*.md` through `agents/G5-*.md` briefs remain the source of scope and ownership.

## Current baseline

- `integration` contains the G1/C1/G5 Wave 0 foundation and the G2 student, G3 exam/support, and G4 admin Wave 1 UI checkpoints. G2-G4 pages render using local mock data. Their client-side role checks, prices, enrolment and device limits, exam timing, marks, and audit records are demonstrations, not production authority.
- Combined build, lint, typecheck, unit/security tests, six Playwright shell tests, formatting, and the high-severity dependency audit passed on 14 December 2026. C1 verified 12/12 RLS tests against fresh PostgreSQL 18 after adding the access-session migration. There is no Git remote configured, so hosted CI has not run.
- `supabase/migrations/0002_announcements_enrolment_expiry.sql` adds an expiry check for batch announcements; G5's focused RLS test passed.
- CI keeps the browser suite in its dedicated Playwright job; the quality job runs unit, security and DB tests with a PostgreSQL service.
- Codex has merged tested domain checkpoints: `@ca/auth.checkAccess`, `@ca/payments.quoteOrder`, `@ca/assessment.gradeAttempt`, and `@ca/integrations.getMeetLink`. These are pure decisions/calculations. They do not authenticate HTTP requests, persist orders/attempts, call providers, or replace UI mocks yet. Read each package README before wiring.
- `0003_access_sessions.sql` adds `profiles.blocked_at`, `devices.active_session_hash`, and student-scoped `playback_grants` with device ownership and RLS. The generated `@ca/contracts` row schemas include them. No session or playback endpoint uses these fields yet.
- Provider credentials can be added later. `.env.example` and `docs/coordination/PROVIDER_SETUP.md` list mock/manual modes and the real secrets to supply at deployment. Live sessions, recordings and test sessions have database tables and UI demos, but are not operational until their routes and adapters are wired.
- Codex added service contracts for live-class scheduling and recording attachment (`@ca/integrations`), protected video token issue (`@ca/auth`), and timed test start/autosave/submit (`@ca/assessment`). These are tested package functions. Their repository adapters and HTTP routes still need implementation.

## Work in this order

1. Merge `integration` into each Antigravity worktree before editing. Preserve the Frappe-only source rule. C1's 12/12 RLS run is merged; keep those checks in the gate as C2-C5 add migrations and routes. Faculty grading still needs verified server access or additive RLS.
2. G2: replace `apps/web/src/components/learn/mock-data.ts` paths with published C2/C3/C1 server interfaces. Catalogue and previews may be public; enrolled lessons, VdoCipher tokens, PDF notes, progress, devices, checkout, invoices and profile data require server authorization. Use the shared `@ca/contracts` types once G1 adds the app dependency. Keep price, coupon, GST, and enrolment decisions on the server.
3. G3: replace `apps/web/src/components/exam/mock-data.ts` paths with C4/C5 APIs. The server owns attempt limits, exam schedule/time, question visibility, scoring, autosave, submission idempotency, results, leaderboard, descriptive uploads, Meet link access, announcements and notifications. Browser timers, tab locks, and fullscreen events supplement those rules.
4. G4: replace `apps/admin/src/components/panel-store.ts` mock authority with server actions/APIs and C1 RLS. Admin/faculty access must be checked server-side, including assigned-batch isolation. Persist course/batch edits, manual enrolment, device resets, refunds, faculty evaluations and audit entries. Paginate student and audit queries on the server.
5. G5: add end-to-end tests for a complete student/admin flow: OTP login and device limit; browse, pay, webhook-confirmed enrolment; protected lesson and notes; exam submit/result; descriptive answer and faculty evaluation; cross-student and cross-batch denials. Test duplicate/invalid webhooks and expired enrolment. Run the required role matrix for every API route and record actual results in `docs/TEST_REPORT.md`.

## Specific wiring for live classes, recordings and tests

- G4: make `/live-classes` create/edit records through verified admin/faculty routes calling `scheduleLiveClass`, with assigned-batch checks. Recordings must become `lesson_assets.kind='recording'` under a protected lesson, then call `attachLiveClassRecording`. Persist the quiz builder, question options, schedule, duration and attempt limit through admin routes.
- G2: replace the recording and ordinary video mock player with a request to the C2 playback route. Send an idempotency key, use the returned short-lived VdoCipher token, and keep the watermark inside fullscreen. Never render `provider_ref` or provider secrets as an authorization token.
- G3: fetch live-class metadata separately from the gated Meet link; call the C5 join route only inside the 15-minute window. Replace mock exam transitions with C4 start, autosave, submit, result and leaderboard routes; show server time/deadline and handle reconnect.
- G5: test cross-batch live-class denial, early/late Meet link denial, recording access and view limits, test schedule/attempt limits, forged options, late autosave, idempotent submit and worker grading. Run with mock providers and ensure production mode fails closed without real keys.

## Release gate

The flow is complete only when real C2-C5 interfaces are wired, no production route depends on demo mock data for access or money, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm audit --audit-level=high`, the DB/RLS suite, and the expanded Playwright flow pass on `integration`. Keep provider keys and real student data out of test and UI bundles. Report remaining provider credentials or deployment setup separately; do not label the product live before those are configured and verified.
