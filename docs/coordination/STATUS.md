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
| G5 qa | 0 | Wave 0 merged; Wave 1 QA in progress | agent/g5-qa | |
| C2 auth | 1 | spec in progress | agent/c2-auth | |
| C3 payments | 1 | not started | agent/c3-payments | |
| C4 assessment | 1 | not started | agent/c4-assessment | |
| C5 integrations | 1 | not started | agent/c5-integrations | |
| G2 learn-ui | 1 | in progress | agent/g2-learn-ui | |
| G3 exam-ui | 1 | in progress | agent/g3-exam-ui | |
| G4 admin | 1 | in progress | agent/g4-admin | |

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

## 2026-12-14 06:45 UTC OPERATOR SOURCE ORDER UPDATE
- Branch and commit: `integration` @ `c72e055`
- Done: owner chose EaseLMS-first implementation on the fixed Next.js/TypeScript/Supabase stack. `docs/EASE_FIRST_PORT_PLAN.md` maps all 30 features. `MASTER_PLAN.md`, both agent rule files and Wave 1 briefs now use EaseLMS first, Frappe for gaps, then CA-specific work.
- Tests run and result: documentation-only change; source paths and EaseLMS SQL/API anchors inspected. No product code changed.
- Security note: do not import EaseLMS resource downloads, progress service-role writes, payment callbacks or disabled type-checking without authorization and tests.
- Blockers: none for existing branch work. Agents should keep their current edits, then merge `integration` after committing a coherent checkpoint.
- Needs from others: G2-G4 and C2-C5 compare current work with the EaseLMS anchors before adding more feature code; G5 reviews adapted routes.

## 2026-12-14 06:50 UTC C2 SOURCE ORDER SYNC
- Branch: `agent/c2-auth`; earlier auth specification and additive schema request committed at `11ecbce`.
- Done: merged the operator's EaseLMS-first plan into C2 and revised `docs/specs/auth.md` to start from EaseLMS auth, enrolment, and progress code. Frappe is a behaviour reference for missing access rules.
- Tests run and result: documentation-only update; `git diff --check` before merge commit.
- Security note: do not carry over EaseLMS service-role progress bypasses or URL-driven resource downloads without ownership checks.
- Blockers: persistent device sessions and playback grants need C1's additive schema request in `REQUESTS.md`.
- Needs from others: C1 to review the additive schema request; G2-G4 to align current UI work with the source order.
