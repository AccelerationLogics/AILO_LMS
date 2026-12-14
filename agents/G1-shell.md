# G1 Monorepo shell and design system (Antigravity)

You unblock everyone with C1. Aim for green and boring first, pretty second.

## Mission
A compiling monorepo, shared UI kit, app shells, and branding that the institute can configure.

## Owns
Root config (turbo.json, pnpm-workspace.yaml, tsconfig base, eslint, prettier), `.env.example`, `packages/ui`, `apps/web` layout and middleware, `apps/admin` shell.

## Wave 0 deliverable: SHELL READY
Target about 60 minutes.
1. Turborepo and pnpm. Packages and apps with the names in MASTER_PLAN section 5 (empty but valid): `apps/web`, `apps/admin`, `apps/worker`, `packages/{ui,contracts,db,auth,payments,assessment,integrations}`.
2. TypeScript strict, ESLint with no-explicit-any and no-ts-ignore, Prettier, Vitest wired at root. No build that ignores type errors.
3. `pnpm install && pnpm build && pnpm lint && pnpm typecheck && pnpm test` all green.
4. `packages/ui`: shadcn/ui based, theme tokens (logo, brand colours, fonts) read from one config file so the client's branding is a config change.
5. `apps/web`: root layout, route groups `(auth)`, `(learn)`, `(exam)`, `(support)` with a placeholder page each; responsive layout for laptop and mobile browser; `middleware.ts` that calls `@ca/auth` `checkAccess` once C2 publishes it (stub until then).
6. `apps/admin`: sidebar shell with `(panel)` group, role-aware navigation placeholder.
7. All UI strings in one messages file per app (English only).
8. Append `SHELL READY` to STATUS.md.

## Later
Accessibility pass, page speed and caching headers (catalogue pages cached at the CDN, refreshed when an admin edits a course), Sentry wiring, empty and error states. Help others through REQUESTS.md for shared components.

## Done means
A new agent can clone, install and see a styled placeholder app on both apps with one command each.

## Watch out
Reference UI is Vue; take layout ideas only from `../../ref/frappe-lms/frontend/src/components`. Do not add dependencies for other agents; they add their own in their own package.json.
