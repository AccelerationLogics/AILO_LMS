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
| C1 schema | 0 | not started | agent/c1-schema | |
| G1 shell | 0 | not started | agent/g1-shell | |
| G5 qa | 0 | not started | agent/g5-qa | |
| C2 auth | 1 | not started | agent/c2-auth | |
| C3 payments | 1 | not started | agent/c3-payments | |
| C4 assessment | 1 | not started | agent/c4-assessment | |
| C5 integrations | 1 | not started | agent/c5-integrations | |
| G2 learn-ui | 1 | not started | agent/g2-learn-ui | |
| G3 exam-ui | 1 | not started | agent/g3-exam-ui | |
| G4 admin | 1 | not started | agent/g4-admin | |

(The operator updates the board. Agents append entries below.)

---

## 2026-12-14 05:54 UTC C1 CONTRACTS v0 FROZEN
- Branch and commit: `agent/c1-schema` @ `3aad5d4`
- Done: 40-table initial migration with RLS; row and API zod contracts; browser, server and service DB clients; test harness; demo seed; schema mapping.
- Tests run and result: migration applied to empty PostgreSQL 18; 6/6 RLS tests passed on a fresh local database; `@ca/contracts` and `@ca/db` TypeScript checks passed (DB package checked in a temporary workspace). Docker Testcontainers timed out on image startup; local PostgreSQL was used for the passing run.
- Security note: student isolation, expiry, correct-answer rows and cross-batch Meet/announcement visibility were tested. Direct non-admin writes remain closed; C2–C5 must authorize server-side service calls. Full table/role RLS matrix is Wave 1 work.
- Blockers: G1 shell has not been merged, so root `pnpm lint && pnpm typecheck && pnpm test` cannot run here yet. Hold READY FOR MERGE until that gate runs.
- Needs from others: operator to merge G1 shell first, then allow C1 to run the root gate and request merge.
