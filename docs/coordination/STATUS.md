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

## 2026-12-14T06:48:05Z G3 WAVE 1 EXAM, ASSIGNMENTS & COMMUNITY UI
- Branch and commit: `agent/g3-exam-ui` @ `7628670`
- Done:
  - Specification `docs/specs/exam-ui.md` covering attempt state machine (`not_started` -> `in_progress` -> `submitted` -> `graded`), server-clock drift sync, 30s offline-queued autosave, mid-test refresh restore, `BroadcastChannel` + `localStorage` single-tab lock, idempotent submit guard, fullscreen/visibility violation handling, and strict no-answer-leak projections.
  - Pure exam & support helpers (`apps/web/src/components/exam/attempt-engine.ts`, `support-utils.ts`), Wave 1 mirrored contracts (`contracts.ts`), centralized English copy (`messages.ts`), inline accessible SVGs (`icons.tsx`), and typed CA domain mocks (`mock-data.ts`).
  - Responsive `(exam)` routes: `/exams`, `/exams/[quizId]`, `/exams/[quizId]/results/[attemptId]`, `/exams/[quizId]/leaderboard`, `/assignments`, `/assignments/[assignmentId]`.
  - Responsive `(support)` routes: `/support`, `/support/doubts`, `/support/announcements`, `/support/notifications`, `/support/live-classes`.
  - Appended module references to `docs/LICENCE_NOTES.md` and non-blocking `@ca/contracts` + `lucide-react` dependency request to `docs/coordination/REQUESTS.md`.
- Tests run and result:
  - `pnpm --filter @ca/web test`: 4/4 test files passed, 27/27 tests passed (`attempt-engine.test.ts` 14, `support-utils.test.ts` 7, `mock-data.test.ts` 3, `middleware.test.ts` 3).
  - `pnpm typecheck`: 14/14 tasks passed.
  - `pnpm lint`: 14/14 tasks passed.
  - `pnpm build`: 10/10 tasks passed (`apps/web` routes built with `/exams/[quizId]` at 6.58 kB route JS).
- Security note (if touching auth, payments, access or student data):
  - Active attempt client projections strip `is_correct` and `explanation`; post-close answer review is gated on `show_answers_after_close && attemptClosed`; live class `meet_url` is returned only when `isEnrolled` and `now` is within `[starts_at - 15m, ends_at]`. Wave 1 uses client-side typed mock data; Wave 2 must replace mock calls with C4/C5 server-enforced endpoints so tampered client requests cannot bypass schedule, attempt limits, or scoring.
- Blockers: none
- Needs from others (also add to REQUESTS.md): G1 to add `@ca/contracts` and `lucide-react` to `apps/web/package.json` (non-blocking). C4 (`@ca/assessment`) and C5 (`@ca/integrations`) interfaces needed for Wave 2 wiring.
- READY FOR MERGE agent/g3-exam-ui @7628670
