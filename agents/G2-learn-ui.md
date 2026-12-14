# G2 Student learning UI (Antigravity)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS learner pages and course player first, adapt useful UI into your owned paths, and use Frappe only for missing flows.

## Mission
Everything a student sees while buying and studying.

## Owns
`apps/web/src/app/(learn)`, `apps/web/src/components/learn`.

## Screens
Dashboard. Catalogue and course detail with a free preview lecture. My courses. Lesson page with the VdoCipher player (token from C2), a moving watermark overlay showing name and phone, PDF notes viewer (signed URL), lecture list with progress, AI summary and notes tabs (feature-flagged, later). Checkout (calls C3 `createOrder`, opens Razorpay, shows result), invoices list, profile, "my devices".

## Frappe fallback reference
`../../ref/frappe-lms/frontend/src/pages/Courses/*`, `Lesson.vue`, `Billing.vue`, `Batches/*` (learner views). Take structure and flows, not code.

## Wave plan
1. `docs/specs/learn-ui.md`: screen list, states (loading, empty, error, expired enrolment, device limit hit, view limit hit), and the contract fields each screen needs.
2. Build with typed mock data from `@ca/contracts` so you are not blocked by backends.
3. Swap in real interfaces as `INTERFACE ... v1 PUBLISHED` posts arrive.

## Acceptance
Works at laptop and phone widths. Every screen has loading, empty and error states. Watermark cannot be removed by CSS toggles in normal use and stays visible in fullscreen. Expired enrolment shows a clear renew path. Playwright smoke test per screen (G5 will extend).

## Watch out
Never put the service-role key or any provider secret in client code. Report watch events (play, pause, position) to C2 sparingly: batch them.
