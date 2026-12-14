# STATUS (append-only, newest at the bottom)

Format for each entry:

## <timestamp UTC> <agent id> <MILESTONE or UPDATE>
- Branch and commit:
- Done:
- Tests run and result:
- Security note (if touching auth, payments, access or student data):
- Blockers:
- Needs from others (also add to REQUESTS.md):

Milestones that others wait for:
- SHELL READY (G1)
- CONTRACTS v0 FROZEN (C1)
- INTERFACE <package> v1 PUBLISHED (C2, C3, C4, C5)
- READY FOR MERGE <branch> (anyone)
- INTEGRATION GREEN (G5)

## Board

| Agent | Wave | State | Branch | Blocked by |
|---|---|---|---|---|
| C1 schema | 0 | merged | agent/c1-schema | |
| G1 shell | 0 | merged | agent/g1-shell | |
| G5 qa | 0 | merged | agent/g5-qa | |
| C2 auth | 1 | not started | agent/c2-auth | |
| C3 payments | 1 | not started | agent/c3-payments | |
| C4 assessment | 1 | not started | agent/c4-assessment | |
| C5 integrations | 1 | not started | agent/c5-integrations | |
| G2 learn-ui | 1 | not started | agent/g2-learn-ui | |
| G3 exam-ui | 1 | not started | agent/g3-exam-ui | |
| G4 admin | 1 | not started | agent/g4-admin | |

(The operator updates the board. Agents append entries below.)

---


## 2026-12-14T05:57:18Z G1 SHELL READY
- Branch and commit: `agent/g1-shell` @`ffe0f26`
- Done:
  - Monorepo root configuration (`package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.env.example`)
  - Shared UI kit and single-file branding theme config (`packages/ui/src/theme/brand.config.ts`, `tailwind.preset.ts`, `styles/globals.css`, `Button`, `Card`, `Badge`, `BrandLogo`, `EmptyState`, `SidebarShell`)
  - Empty-but-valid workspace stubs (`apps/worker`, `packages/{contracts,db,auth,payments,assessment,integrations}`)
  - `apps/web` student portal shell (root layout, responsive layout, `(auth)/login`, `(learn)/courses`, `(exam)/exams`, `(support)/support` placeholder routes, centralized `src/messages/en.ts`, `src/middleware.ts` `checkAccessStub` with Wave 1 TODO for `@ca/auth`)
  - `apps/admin` admin/faculty shell (root layout, `(panel)` layout & overview page, role-aware `getPanelNavItems` placeholder, centralized `src/messages/en.ts`)
- Tests run and result:
  - `pnpm build`: 10/10 tasks passed (`apps/web`, `apps/admin`, `apps/worker`, all 7 packages)
  - `pnpm lint`: 11/11 tasks passed (strict ESLint, no `any`, no `@ts-ignore`)
  - `pnpm typecheck`: 11/11 tasks passed (`tsc --noEmit`)
  - `pnpm test`: 11/11 tasks passed (`@ca/ui`: 3/3 passed; `@ca/admin`: 2/2 passed; `@ca/web`: 3/3 passed; 7 empty packages `--passWithNoTests`)
  - `pnpm format:check`: passed
- Security note (if touching auth, payments, access or student data): `apps/web/src/middleware.ts` currently uses `checkAccessStub` (temporary Wave 0 stub redirecting `/account/*` and `/api/private/*` when `ca_session` cookie is absent). Must be replaced by `checkAccess` from `@ca/auth` once C2 publishes `INTERFACE @ca/auth v1`.
- Blockers: none
- Needs from others (also add to REQUESTS.md): C2 to publish `INTERFACE @ca/auth v1` (`checkAccess`) in Wave 1.
- READY FOR MERGE `agent/g1-shell` @`ffe0f26`

## 2026-12-14 05:54 UTC C1 CONTRACTS v0 FROZEN
- Branch and commit: `agent/c1-schema` @ `3aad5d4`
- Done: 40-table migration with RLS; row and API zod contracts; browser, server and service DB clients; test harness; demo seed; schema mapping.
- Tests run and result: migration applied to empty PostgreSQL 18; 6/6 RLS tests passed on a fresh local database; `@ca/contracts` and `@ca/db` TypeScript checks passed. Docker Testcontainers timed out on image startup; local PostgreSQL was used for the passing run.
- Security note: student isolation, expiry, correct-answer rows and cross-batch Meet/announcement visibility were tested. Direct non-admin writes remain closed; C2-C5 must authorize server-side service calls. Full table/role RLS matrix is Wave 1 work.
- Blockers: full root checks pending after merging G1 shell into this branch.
- Needs from others: none.

## 2026-12-14 06:09 UTC C1 READY FOR MERGE
- Branch and commit: `agent/c1-schema` @ `bc30fa4`
- Done: merged G1 shell into C1, resolved contract and DB package stubs, regenerated pnpm lockfile, added Node worker DB entry point and Turbo database-test environment pass-through.
- Tests run and result: `pnpm build` 10/10; `pnpm lint` 12/12; `pnpm typecheck` 12/12; `pnpm test` 13/13 with 6/6 RLS tests against a fresh local PostgreSQL database. Node imports of the compiled contracts and DB worker entry point passed.
- Security note: C1's six RLS checks cover student isolation, expired enrolment, hidden question rows, previews, and cross-batch Meet and announcements. Full matrix is Wave 1 work.
- Blockers: none for merge. `pnpm format:check` reports CRLF formatting across G1 and C1 files on this Windows checkout; it is outside the required merge gate.
- Needs from others: G1 to resolve the checkout-wide formatting rule; G5 to extend the RLS role matrix in Wave 1.
- READY FOR MERGE `agent/c1-schema` @`bc30fa4`

## 2026-12-14 05:57 UTC G5 WAVE 0 QA SCAFFOLDING
- Branch and commit: `agent/g5-qa` @ `834c0cf`
- Done: CI workflow, Playwright smoke test scaffolding, k6 load scripts, security test scaffolding, and test report templates.
- Tests run and result: client-bundle secret scan 3/3 passed. Full Playwright E2E was deferred until the shell and schema were merged.
- Security note: secret scan and five-role access matrix scaffold added.
- Blockers: none for merge; integration verification is next.
- Needs from others: G5 to merge `integration` into its worktree and run integration checks.
- READY FOR MERGE `agent/g5-qa` @`834c0cf`


## 2026-12-14T06:32:41Z G5 INTEGRATED QA UPDATE (CI FIXED, E2E GREEN, AUDIT RED)
- Branch and commit: `agent/g5-qa` @`de27137`
- Done:
  - Merged `integration` (`61a9bf4`) into `agent/g5-qa` and updated `pnpm-lock.yaml` for `@ca/e2e` and `@ca/security`.
  - Fixed `.github/workflows/ci.yml`: added `postgres:16-alpine` service + `CA_TEST_DATABASE_URL` to `quality` and `db-tests`, replaced missing `pnpm test:rls` with `pnpm --filter @ca/test-support test`, and added complete URL/DB/placeholder env vars for `e2e`.
  - Hardened `tests/security/bundle-secret-scan.test.ts` to block `@ca/db/service`, `@ca/db/service-core`, and `@ca/db/worker` in UI/client files.
  - Completed read-only review of C1 in `docs/reviews/C1-schema.md`, updated `docs/TEST_REPORT.md`, marked operator request `done` in `docs/coordination/REQUESTS.md`, and logged blocking audit/RLS follow-ups.
- Tests run and result:
  - `pnpm build`: **13/13** passed
  - `pnpm lint`: **14/14** passed
  - `pnpm typecheck`: **14/14** passed
  - `pnpm --filter "!@ca/test-support" --filter "!@ca/e2e" test`: passed (`@ca/ui` 3/3, `@ca/web` 3/3, `@ca/admin` 2/2, `@ca/security` 3/3)
  - `pnpm --filter @ca/e2e test`: **6/6** Playwright tests passed (`chromium-desktop` + `chromium-mobile`)
  - `pnpm audit --audit-level=high`: **FAILED** (14 advisories: 10 moderate, 2 high via `apps/admin > next > postcss <=8.5.17`, 2 critical via `tests/support > vitest@^3.0.0 > tinypool <=2.1.1`)
  - `@ca/test-support` RLS suite: **Not run** locally (Docker Desktop and local `postgresql-x64-18` service stopped)
- Security note (if touching auth, payments, access or student data): Flagged `visible_announcements` missing `valid_until` check and missing `faculty` RLS test coverage in `docs/reviews/C1-schema.md`; flagged 2 critical (`tinypool`) and 2 high (`postcss`) advisories blocking CI `dependency-audit`.
- Blockers: `pnpm audit --audit-level=high` fails until C1 bumps `vitest` in `tests/support/package.json` and G1 resolves `postcss` (`>=8.5.18`).
- Needs from others (also add to REQUESTS.md): `C1` (bump `vitest` to `^5.1.2` + add `valid_until` check to `visible_announcements`); `G1` (override/upgrade `postcss >=8.5.18`).
- READY FOR MERGE `agent/g5-qa` @`de27137`
