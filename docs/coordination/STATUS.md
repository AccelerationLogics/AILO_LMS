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

## 2026-12-14 06:52 UTC G2 WAVE 1 LEARN UI
- Branch and commit: `agent/g2-learn-ui` @ `98f2bb1`
- Done:
  - Spec (`docs/specs/learn-ui.md`) with full 9-screen list, state matrix (`loading`, `empty`, `error`, `expired_enrolment`, `device_limit_hit`, `view_limit_hit`), and exact `@ca/contracts` field mapping.
  - Shared `(learn)/layout.tsx` + `LearnShellFrame` using `@ca/ui` `SidebarShell` and responsive learning sub-nav bar.
  - Interactive Wave 1 screens backed by typed mock data mirroring `@ca/contracts` (`contracts.ts`, `mock-data.ts`, `messages.ts`): `/dashboard`, `/courses`, `/courses/[courseId]`, `/courses/[courseId]/lessons/[lessonId]`, `/my-courses`, `/checkout`, `/invoices`, `/profile`, `/devices`.
  - Protected lesson player (`DrmPlayer`) with VdoCipher placeholder, fullscreen-contained tamper-resistant moving watermark (`name` + `phone`), `WatchEventBatcher` queue, expiring signed-URL PDF notes viewer, per-lecture view-limit counter, and default-off feature-flagged AI summary/notes tabs.
  - Integer-paise INR formatting, coupon evaluation, CGST/SGST vs IGST checkout breakdown, optional GSTIN validation, Razorpay test checkout simulation, and sequential FY GST invoice download states.
  - Appended Frappe reference attributions to `docs/LICENCE_NOTES.md` and G2->G1 dependency request (`@ca/contracts`, `lucide-react` in `apps/web/package.json`) to `docs/coordination/REQUESTS.md`.
- Tests run and result:
  - `pnpm build`: 10/10 tasks passed (all 14 `@ca/web` routes compiled)
  - `pnpm lint`: 14/14 tasks passed
  - `pnpm typecheck`: 14/14 tasks passed
  - `pnpm --filter @ca/web test`: 5/5 test files, 21/21 tests passed (`pricing.test.ts` 5/5, `watermark.test.ts` 4/4, `watch-events.test.ts` 3/3, `access-gating.test.ts` 6/6, `middleware.test.ts` 3/3)
  - `pnpm --filter @ca/security test`: 1/1 test file, 3/3 tests passed (`bundle-secret-scan.test.ts`)
- Security note (what could go wrong — auth, payments, access, student data):
  - Wave 1 checkout totals, coupon discounts, enrolment checks, view-limit counters, and device-limit checks run against client mock data; Wave 2 MUST replace all mock computations with authoritative C2 (`@ca/auth`) and C3 (`@ca/payments`) server endpoints and webhook-verified enrolments so client state cannot be spoofed for pricing, view counts, or expiry.
  - Client-side DOM watermark `MutationObserver` deters casual DevTools hiding but cannot stop OS-level screen recording; server-issued VdoCipher OTPs (C2) and short-lived signed URLs for notes/invoices remain mandatory in Wave 2.
  - Only student `name`, verified `phone`, `email`, billing address, and optional `buyer_gstin` appear in UI forms; no card/UPI secrets or service keys exist in client bundles (verified by `bundle-secret-scan.test.ts`).
- Blockers: none
- Needs from others: G1 to add `@ca/contracts` and `lucide-react` to `apps/web/package.json` (logged in `REQUESTS.md`, non-blocking); C2/C3/C1 APIs in Wave 2 to swap out `mock-data.ts`.
- READY FOR MERGE agent/g2-learn-ui @98f2bb1
