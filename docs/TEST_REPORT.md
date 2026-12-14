# CA LMS Test Report

## Current integration status after C1 access-session migration and C2-C5 domain checkpoints

`integration` now includes tested pure functions for access decisions, order quotes, MCQ grading and Meet-link access. C1 added account blocking, a device session hash and student-scoped playback grants in `0003_access_sessions.sql`. The 12/12 RLS suite passed against fresh PostgreSQL 18 after this migration. The combined build (10/10), lint (14/14), typecheck (14/14), unit/security tests, format check and high-severity dependency audit passed. Six browser shell tests are merged. Authenticated API routes, provider adapters, persistent payment/attempt flows and end-to-end business journeys are still missing, so the platform is not release-ready. Hosted CI has not run because no Git remote is configured.

## Latest G5 QA & PostgreSQL RLS Verification (2026-12-14)

- **Branch / Base:** `agent/g5-qa` merged with `integration` (`9e6a2b3`)
- **`pnpm build`:** **10/10** tasks passed (student and admin routes compiled)
- **`pnpm lint`:** **14/14** tasks passed
- **`pnpm typecheck`:** **14/14** tasks passed
- **`pnpm --filter "!@ca/e2e" test` (with `CA_TEST_DATABASE_URL` on fresh PostgreSQL 18):**
  - `@ca/test-support` (`tests/support/rls.test.ts`): **11/11 passed** (`0001_core.sql` + `0002_announcements_enrolment_expiry.sql`, including `faculty` assigned-batch isolation, `live_classes` `[starts_at - 15m, ends_at]` window, `revoked_at` access revocation, and `anon`/`student`/`faculty` `INSERT`/`UPDATE`/`DELETE` write denials)
  - `@ca/web`: **45/45** passed (8 files)
  - `@ca/admin`: **14/14** passed (6 files)
  - `@ca/ui`: **3/3** passed (1 file)
  - `@ca/security`: **3/3** passed (1 file)
- **`pnpm --filter @ca/e2e test`:** **6/6** browser shell tests passed (`chromium-desktop` + `chromium-mobile`)
- **`pnpm format:check`:** passed
- **`pnpm audit --audit-level=high`:** exit **0** (5 moderate advisories remain)
- **Hosted CI:** not run (no Git remote configured)
- **Server-Backed Flow & Release Gate Status:** **BLOCKED** — `C2`–`C5` server interfaces/APIs (`packages/{auth,payments,assessment,integrations}`, `apps/web/src/app/api/*`) and `G1` `@ca/contracts` app dependency updates are not implemented on `integration` yet. See `docs/coordination/ANTIGRAVITY_HANDOFF.md` and `STATUS.md`.

## 1. Database & RLS Matrix (`C1` + `G5`)
- **Migrations Tested (`0001_core.sql` + `0002_announcements_enrolment_expiry.sql`):** Applied cleanly from empty PostgreSQL 18 (`CA_TEST_DATABASE_URL` against ephemeral local `initdb` cluster).
- **RLS Coverage Verified (`tests/support/rls.test.ts`, 11/11 passing):**
  - All 40 `public` tables have RLS enabled; `admin_all` is the sole write policy across `pg_policies`.
  - Catalogue/free-preview vs. enrolled lesson gating, expired enrolment (`valid_until`), and immediate `revoked_at` revocation verified.
  - `faculty` assigned-batch isolation verified (`batches`, `courses`, `enrollments`, `announcements`, `live_classes`, `lessons`).
  - `live_classes.meet_url` time-window gating (`[starts_at - 15m, ends_at]`) verified.
  - Live `INSERT` / `UPDATE` / `DELETE` rejections verified for `anon`, `student`, and `faculty`.
- **Open Schema Review Items:** See `docs/reviews/C1-schema.md` (faculty evaluation/attempt read path via server endpoints vs. additive RLS; `visible_batches` / `visible_leaderboard` edge cases).

## 2. End-to-End Flows (Playwright)
| Flow | Spec | Status | Notes |
|---|---|---|---|
| Wave 0 shell smoke | `tests/e2e/smoke.spec.ts` | **6/6 Passed** | Desktop Chrome + Pixel 7 mobile across `/`, `/courses`, `/exams`, `/support`, `/login`, admin `/`, and `/account/devices` auth stub redirect |
| Signup & OTP login + 2-device block | Planned | Blocked | Awaits C2 `@ca/auth` & `/api/auth` |
| Razorpay checkout, duplicate/invalid webhook, failed payment | Planned | Blocked | Awaits C3 `@ca/payments` & `/api/payments` |
| Coupons (valid & expired) | Planned | Blocked | Awaits C3 `@ca/payments` & G4 wiring |
| Protected lecture, signed notes & expired enrolment | Planned | Blocked | Awaits C2 `@ca/auth` & G2 wiring |
| Timed mock test & results | Planned | Blocked | Awaits C4 `@ca/assessment` & G3 wiring |
| Descriptive submission & faculty evaluation | Planned | Blocked | Awaits C4 `@ca/assessment`, G3 & G4 wiring |
| Cross-student & cross-batch denials | Planned | Blocked | Awaits C2–C5 API routes |

## 3. Security Verification (`tests/security`)
- Client bundle & UI-source secret scan (`tests/security/bundle-secret-scan.test.ts`): **3/3 Passed**.
- Dependency audit (`pnpm audit --audit-level=high`): **Passed (0 high/critical)**; 5 moderate advisories remain.
- API 5-role access tests & IDOR checks: Scaffolded (`tests/security/access-matrix.scaffold.ts`), blocked on C2–C5 API routes.

## 4. Load & Spike Benchmarks (`tests/load`)
- **2,000 concurrent browsing:** Skeleton (`tests/load/browsing-peak.k6.js`) — Not run.
- **10,000 mock-test start spike (60s):** Skeleton (`tests/load/mock-test-spike.k6.js`) — Not run.
- **Environment note:** Must run against dedicated Mumbai staging stack (Supabase + Redis + scaled web/worker), not a developer laptop.

## 5. Final Code Quality Audit
- Type safety, dependency health, hardcoded literals check, bypassed safety check audit: Planned for Wave 3.
