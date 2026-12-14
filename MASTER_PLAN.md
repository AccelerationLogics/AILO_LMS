# MASTER PLAN: Build CA LMS with EaseLMS first, then Frappe gaps

## 1. Goal

A web LMS for one CA coaching institute (CA Foundation, Intermediate, Final), sized for 10,000 students, go-live 31 January 2027.

Source order, decided by the owner on 14 December 2026: keep Next.js, TypeScript and Supabase; reuse the in-scope EaseLMS implementation first; use Frappe Learning to fill behaviour EaseLMS lacks; then build CA-specific gaps. Read `docs/EASE_FIRST_PORT_PLAN.md` before starting or continuing a feature. This source order supersedes any Frappe-first wording in an individual agent brief. Reuse code only after adapting it to our contracts and tests. The existing shell, schema, and work in agent branches stay in place.

Worst load: a mock test that all 10,000 students start in the same minute. Normal peak: about 2,000 students online.

## 2. Scope: 30 features and who owns them

Web only, laptop first, works in mobile browsers. Anything not listed is out.

| # | Feature | Backend | UI |
|---|---|---|---|
| 1 | Student dashboard | C1 views | G2 |
| 2 | Catalogue, course page, free preview | C1 | G2 |
| 3 | Protected video (VdoCipher DRM) | C2 token API | G2 player |
| 4 | Moving watermark (student name and phone) | C2 payload | G2 |
| 5 | PDF notes via expiring signed URLs | C2 | G2 viewer |
| 6 | Progress tracking | C2 events | G2 |
| 7 | Leaderboards | C4 | G3 |
| 8 | MCQ quizzes with explanations | C4 | G3 player, G4 builder |
| 9 | Timed, scheduled mock exams, negative marking | C4 | G3, G4 |
| 10 | Tab-switch and fullscreen control | C4 | G3 |
| 11 | Descriptive answer upload | C4 | G3 |
| 12 | Faculty evaluation with marks and annotation | C4 | G4 |
| 13 | AI quiz or exam generator | C5 | G4 review screen |
| 14 | AI video summary | C5 | G2, G4 |
| 15 | AI notes | C5 | G2, G4 |
| 16 | Live classes (Google Meet link, enrolled students only) | C5 | G3, G4 |
| 17 | Class recordings as protected lectures | C2 | G4 |
| 18 | Doubts (lesson discussions) | C1 tables | G3, G4 |
| 19 | Announcements | C5 | G3, G4 |
| 20 | Email and in-app notifications | C5 | G3 |
| 21 | WhatsApp and web push | C5 | G3 |
| 22 | Razorpay checkout, webhook-confirmed enrolment | C3 | G2 |
| 23 | GST invoices (PDF) | C3 | G2 |
| 24 | Coupons and offers | C3 | G4 |
| 25 | Phone OTP login | C2 | C2 pages |
| 26 | Two-device limit, admin device reset | C2 | G4 |
| 27 | Enrolment validity, per-lecture view limits | C2 | G4 |
| 28 | Batches and offline (manual) enrolment | C2 logic, C1 | G4 |
| 29 | Course builder, student management, faculty roles | C1 RLS | G4 |
| 30 | Reports, analytics, referral programme | C1 views, C5 referral | G4 |

Out of scope: iOS or Android apps, certificates, programs, jobs board, SCORM, programming exercises, badges, gateways other than Razorpay, multi-currency, languages other than English (keep all UI strings in one place so translation is possible later).

## 3. Source order and feature gaps

`docs/EASE_FIRST_PORT_PLAN.md` maps all 30 features to concrete EaseLMS modules, Frappe fallbacks, and new work. EaseLMS is the primary source for dashboards, catalogue, course pages and builder, lesson UI, progress, basic quizzes, reports, and email patterns. Frappe is the next source for batches, scheduled/negative-marked quizzes, assignments, Google Meet, discussions, announcements, Razorpay, GST and coupons. CA-only work includes VdoCipher DRM/watermark, phone OTP and device/view limits, WhatsApp and web push, leaderboards, referrals, PDF annotation and GST invoice PDF. Verify any claimed source behaviour in code before counting it as complete.

## 4. Stack (fixed)

- Monorepo: Turborepo + pnpm. TypeScript strict everywhere. No `any`, no `@ts-ignore`, no build that ignores type errors.
- Web apps: Next.js (App Router), Tailwind, shadcn/ui. `apps/web` for students, `apps/admin` for admin and faculty.
- Data: Supabase (Postgres, Auth, Storage), Mumbai region. Row Level Security on every table.
- Validation and contracts: zod in `packages/contracts`.
- Background jobs: Upstash Redis queue plus a Node worker in `apps/worker`.
- Payments: Razorpay. Video: VdoCipher. SMS or WhatsApp OTP: provider interface with a mock. Live: Google Meet links.
- Tests: Vitest (unit), Playwright (e2e), k6 (load). Postgres testcontainers for DB tests.
- Monitoring: Sentry.

## 5. Repo layout and ownership

One owner per path. If a path is not listed under your "Owns", it is not yours.

| Path | Owner |
|---|---|
| root config (turbo, pnpm-workspace, tsconfig base, eslint, prettier), `.env.example` | G1 |
| `packages/ui`, `apps/web/src/app/layout.tsx`, `apps/web/src/middleware.ts`, `apps/admin` shell | G1 |
| `supabase/migrations`, `supabase/seed`, `packages/contracts`, `packages/db`, `tests/support` | C1 |
| `packages/auth`, `apps/web/src/app/api/auth`, `apps/web/src/app/api/access`, `apps/web/src/app/(auth)` | C2 |
| `packages/payments`, `apps/web/src/app/api/payments` | C3 |
| `packages/assessment`, `apps/web/src/app/api/assessment`, `apps/worker` (runner and `jobs/assessment`) | C4 |
| `packages/integrations`, `apps/web/src/app/api/integrations`, `apps/worker/src/jobs/integrations` | C5 |
| `apps/web/src/app/(learn)`, `apps/web/src/components/learn` | G2 |
| `apps/web/src/app/(exam)`, `apps/web/src/app/(support)`, `apps/web/src/components/exam` | G3 |
| `apps/admin/src/app/(panel)`, `apps/admin/src/components` | G4 |
| `tests/e2e`, `tests/load`, `tests/security`, `.github/workflows`, `docs/reviews`, `docs/TEST_REPORT.md` | G5 |
| `docs/coordination`, `docs/specs/<own-area>` | everyone (append only in coordination; own area in specs) |

Dependencies: add a package dependency only in your own package.json. Only G1 changes root dependencies.

## 6. Reference code

Located outside the repo, read-only. From your worktree (`<ROOT>/wt/<id>`):
- `../../ref/easelms` (primary feature source: Next.js UI and routes, Supabase SQL/RLS, React hooks, payment and email flows). Its `courses` and `lessons` use integer IDs and its app combines student/admin routes; adapt to our UUID contracts and split apps. Its Next config ignores type errors, so our strict checks remain mandatory.
- `../../ref/frappe-lms` (secondary behaviour and test source: Python backend in `lms/lms/`, Vue UI in `frontend/src/`, tests in `lms/tests/` and each doctype's `test_*.py`, e2e in `e2e/`)

Useful anchors verified on 14 Dec 2026: `lms/lms/payments.py`, `lms/lms/utils.py` (including `apply_gst`), `lms/lms/api.py`, `lms/lms/permissions.py`, `lms/auth.py`, `lms/lms/doctype/*` (77 doctypes; port only in-scope ones), `lms/tests/api/test_payments.py`, `lms/tests/security/test_payment_callback_verification.py`, `lms/tests/test_coupon_redemption.py`, `frontend/src/pages/*.vue`, `e2e/quiz.spec.ts`.

Known weak spots in the reference, so we do not copy them: GST rate `0.18` and country `India` are literals; `ignore_permissions` is used 23 times in `api.py` and every use must be understood before porting the behaviour behind it.

## 7. Waves and milestones

- **Wave 0** (start here): C1 posts CONTRACTS v0 FROZEN. G1 posts SHELL READY. G5 sets up CI and test harness. Nobody else starts building yet.
- **Wave 1**: C2, C3, C4, C5, G2, G3, G4 start. First compare the assigned EaseLMS module to our feature contract, write the spec and tests, then adapt its implementation behind the published contracts. Use Frappe only for the remaining behaviour. UI agents use typed mock data until the backend interface is published.
- **Wave 2**: integration. Replace mocks with real calls. G5 runs the end-to-end flows against `integration` daily and posts INTEGRATION GREEN or the failures.
- **Wave 3**: AI features (C5, G4), hardening, load test at 10,000 students, security review, backup and restore drill.

AI features are last on purpose. They must never block launch.

## 8. Coordination protocol

1. One git worktree per agent at `<ROOT>/wt/<id>`, on branch `agent/<id>-<name>`, created from `integration`. Two agents never share a working directory.
2. Start of every session: `git fetch` is not needed (same repo); run `git merge integration`, then read STATUS.md.
3. Commit small and often on your own branch. Conventional commit messages.
4. When a milestone or a coherent chunk is ready: run `pnpm lint && pnpm typecheck && pnpm test`, push your branch state, append `READY FOR MERGE <branch> @<commit>` to STATUS.md, then stop and wait. The operator merges into `integration`.
5. Lockfile conflicts: after merging integration, run `pnpm install` and commit the regenerated `pnpm-lock.yaml`. Never hand-edit it.
6. Cross-agent needs go in REQUESTS.md. Do not edit another agent's files, even for a one-line fix.
7. Contracts (`packages/contracts`, migrations) are additive-only after CONTRACTS v0 FROZEN.
8. Publish an interface (typed functions and zod schemas, plus a short README in your package) before others need it. Announce it as INTERFACE <package> v1 PUBLISHED.

## 9. Testing standard

- Test first. For reused EaseLMS behaviour, write a meaningful test because its checked-out implementation has limited automated coverage. For behaviour taken from Frappe, translate the matching Frappe test (Python, Vitest or Playwright) into our stack before writing the code.
- DB-backed tests use a Postgres testcontainer with the repo migrations applied and a stub of the Supabase `auth` schema, provided by C1 in `tests/support`. Do not run `supabase start` in worktrees; ports collide. Only C1 and G5 run the full Supabase stack, one at a time.
- External services (Razorpay, VdoCipher, WhatsApp, Meet, AI) are behind interfaces with mocks. CI never calls a real provider.
- Every API route has an access test: anon, student, unenrolled student, faculty, admin.

## 10. Security rules

- Never trust the client for price, marks, enrolment, role or time. The server computes them.
- The Supabase service-role key exists only in server code and the worker. Never in browser bundles. Never inside a UI package.
- Webhooks verify signatures and are idempotent (unique event id).
- Signed URLs for notes, uploads and invoices expire in minutes.
- Student data: store only name, phone, email. Card and UPI data never touch us.
- Audit log for admin actions: refunds, access changes, deletions, device resets.
- Rate limit login, OTP and payment endpoints.

## 11. Report format when you stop

1. What you finished (bullets, with file paths)
2. Tests run and exact results
3. What could go wrong (for auth, payments, access, student data)
4. Blockers and requests
5. What you will do next

Keep it short. If you could not verify something, say so. Do not guess numbers.
