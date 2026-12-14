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

## 2026-12-14T06:50:00Z G4 WAVE 1 ADMIN & FACULTY PANEL READY
- Branch and commit: `agent/g4-admin` @`19dbbc2`
- Done:
  - Spec & documentation: `docs/specs/admin-ui.md` (13 screens, `admin` vs `faculty` role matrix, server-pagination rules, destructive confirmation + `audit_log` matrix, PDF annotation JSON contract), `docs/LICENCE_NOTES.md` (Frappe LMS reference flows), `docs/coordination/REQUESTS.md` (non-blocking Wave 2 requests to G1 & C2).
  - Typed contracts mirror, centralized English strings, inline accessible SVGs, and pure store (`apps/admin/src/components/contracts.ts`, `messages.ts`, `icons.tsx`, `panel-store.ts`, `panel-context.tsx`, `role-guard.tsx`, `confirm-modal.tsx`, `pagination-controls.tsx`).
  - All 13 `(panel)` routes & interactive Wave 1 components (`/` overview, `/courses` Course Builder with drag/button reorder & VdoCipher/PDF placeholders, `/batches`, `/students` server-paginated 120-student demo directory + manual enrolment + confirmation-gated actions, `/exams` quiz/mock/MCQ builder, `/evaluations` interactive SVG PDF annotator saving JSON separately from immutable `storage_path`, `/doubts`, `/announcements`, `/live-classes` with recording attachment, `/coupons`, `/reports`, `/referrals` with Wave 3 AI queue placeholder, `/audit-log`).
  - 5 new Vitest suites (12 new tests + 2 existing shell navigation tests = 14 tests total) covering faculty assigned-batch isolation, admin-only route guard, student pagination/search slicing, destructive confirmation -> `audit_log` creation, chapter/lecture reorder persistence, and annotation JSON round-trip.
- Tests run and result:
  - `pnpm build`: 10/10 tasks passed (`@ca/admin` compiled & statically generated 16/16 routes)
  - `pnpm lint`: 14/14 tasks passed (strict ESLint, zero `any`, zero `@ts-ignore`)
  - `pnpm typecheck`: 14/14 tasks passed (`tsc --noEmit`)
  - `pnpm --filter @ca/admin test`: 6/6 test files passed, 14/14 tests passed
- Security note (if touching auth, payments, access or student data): Wave 1 role switcher (`Admin` vs `Faculty`) and mock store in `PanelProvider` are UI-only preview scaffolding; Wave 2 must enforce `@ca/auth` session verification, `faculty_batch_assignments` RLS/API filtering, and server-side `audit_log` writes on every destructive action (`student.block`, `device.reset`, `enrollment.revoke`, `enrollment.extend_validity`, `enrollment.manual_create`, deletions). Student mock data uses synthetic names/phones only.
- Blockers: none
- Needs from others (also add to REQUESTS.md): G1 to add `@ca/contracts` and `lucide-react` to `apps/admin/package.json` for Wave 2; C2 to publish server endpoints for student management actions & paginated student listing.
- READY FOR MERGE `agent/g4-admin` @`19dbbc2`
