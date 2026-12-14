# CA LMS Test Report

## Latest operator integration check (2026-12-14)

- Branch: `integration` after merging G5, G2, G3 and G4 Wave 1 checkpoints.
- `pnpm build`: 10/10 tasks passed; student and admin routes compiled.
- `pnpm lint`: 14/14 tasks passed. `pnpm typecheck`: 14/14 tasks passed.
- Unit/security run excluding DB and E2E: passed; web 45/45 and admin 14/14 tests passed.
- `pnpm --filter @ca/e2e test`: 6/6 browser shell tests passed.
- `pnpm format:check`: passed after adding cross-platform line-ending handling and formatting seven remaining files.
- `pnpm audit --audit-level=high`: exit 0; five moderate advisories remain.
- DB/RLS: not rerun locally. Docker is stopped; the installed PostgreSQL service could not be started from this session. The new announcement-expiry migration and seventh RLS test need a PostgreSQL run.
- Hosted CI: not run; this local repository has no Git remote configured.
- Product flow: G2-G4 pages still use mock data. See `docs/coordination/ANTIGRAVITY_HANDOFF.md` for server integration and acceptance gate.

> **Earlier G5 branch report:** Wave 0 QA run in `wt/g5` at base `61a9bf4`. The results below are historical; use the operator check above for the latest merged state.

## 1. Earlier G5 Branch Run Summary
- **Date (UTC):** 2026-12-14
- **Branch / Base:** `agent/g5-qa` merged with `integration` (`61a9bf4`)
- **Build (`pnpm build`):** **13/13 tasks passed** (`apps/web`, `apps/admin`, `apps/worker`, all 7 packages)
- **Lint (`pnpm lint`):** **Passed** across all workspace projects
- **Typecheck (`pnpm typecheck`):** **14/14 tasks passed** (includes `@ca/e2e` and `@ca/security`)
- **Unit & Security Tests (`pnpm --filter "!@ca/test-support" --filter "!@ca/e2e" test`):** **Passed** (`@ca/ui` 3/3, `@ca/web` 3/3, `@ca/admin` 2/2, `@ca/security` 3/3)
- **Playwright E2E (`pnpm --filter @ca/e2e test`):** **6/6 passed** in 56.6s (`chromium-desktop` + `chromium-mobile`)
- **Dependency Audit (`pnpm audit --audit-level=high`):** **FAILED (Exit 1)** — 14 vulnerabilities (10 moderate, **2 high**, **2 critical**)
- **Overall Integration Status:** **PARTIAL / RED ON AUDIT** (Playwright & code checks green; `pnpm audit` and local DB/RLS rerun blocked locally until Docker/Postgres and vulnerable dependency fixes land)

## 2. Database & RLS Matrix (`C1` + `G5`)
- **CI Workflow Fixed:** Updated `.github/workflows/ci.yml` so both `quality` and `db-tests` run `postgres:16-alpine` with `CA_TEST_DATABASE_URL`, and `db-tests` calls `pnpm --filter @ca/test-support test` (replacing missing `pnpm test:rls`).
- **Local `@ca/test-support` Run:** Not executed in this G5 session (Docker Desktop and `postgresql-x64-18` service are stopped on host; C1 previously reported 6/6 RLS tests green against local PostgreSQL before merge).
- **Read-Only Review:** See `docs/reviews/C1-schema.md` (flagged `visible_announcements` missing `valid_until` expiry check, missing `faculty` matrix tests, and faculty evaluation read gap).

## 3. End-to-End Flows (Playwright)
| Flow | Spec | Status | Notes |
|---|---|---|---|
| Wave 0 shell smoke | `tests/e2e/smoke.spec.ts` | **6/6 Passed** | Desktop Chrome + Pixel 7 mobile across `/`, `/courses`, `/exams`, `/support`, `/login`, admin `/`, and `/account/devices` auth stub redirect |
| Signup & OTP login + 2-device block | Planned | Not started | Awaits C2 & G2 |
| Razorpay checkout, duplicate webhook, failed payment | Planned | Not started | Awaits C3 & G2 |
| Coupons (valid & expired) | Planned | Not started | Awaits C3 & G4 |
| Protected lecture & unenrolled denial | Planned | Not started | Awaits C2 & G2 |
| Timed mock test & results | Planned | Not started | Awaits C4 & G3 |
| Descriptive submission & faculty marks | Planned | Not started | Awaits C4, G3 & G4 |
| Faculty cross-batch isolation | Planned | Not started | Awaits C1 & G4 |

## 4. Security Verification (`tests/security`)
- Client bundle & UI-source secret scan (`tests/security/bundle-secret-scan.test.ts`): **3/3 Passed** (covers `SUPABASE_SERVICE_ROLE_KEY`, Razorpay, VdoCipher, VAPID, AI keys, and `@ca/db/{service,service-core,worker}`).
- Dependency audit (`pnpm audit --audit-level=high`): **Failed**:
  - **2 Critical:** `tests__support > vitest@^3.0.0 > tinypool <= 2.1.1` (prototype pollution to RCE; patched `>= 2.1.2`).
  - **2 High:** `apps__admin > next > postcss <= 8.5.17` (path traversal / file read in sourceMappingURL; patched `>= 8.5.18`).
- API 5-role access tests & IDOR checks: Scaffolded (`tests/security/access-matrix.scaffold.ts`).

## 5. Load & Spike Benchmarks (`tests/load`)
- **2,000 concurrent browsing:** Skeleton (`tests/load/browsing-peak.k6.js`) — Not run
- **10,000 mock-test start spike (60s):** Skeleton (`tests/load/mock-test-spike.k6.js`) — Not run
- **Environment note:** Must run against dedicated Mumbai staging stack (Supabase + Redis + scaled web/worker), not a developer laptop.

## 6. Final Code Quality Audit
- Type safety, dependency health, hardcoded literals check, bypassed safety check audit: Planned for Wave 3.
