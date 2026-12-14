# G4 Admin and faculty panel (Antigravity)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS admin course builder, learners, dashboard and settings first; use Frappe for batch, live-class and evaluation gaps.

## Mission
Everything the institute runs from a laptop.

## Owns
`apps/admin/src/app/(panel)`, `apps/admin/src/components`. Server actions here must be thin: business logic lives in the packages. Ask the package owner through REQUESTS.md when something is missing.

## Screens
Course builder (Level, Subject, Chapter, Lecture, drag ordering). Lecture and PDF upload (VdoCipher id or upload, storage upload). Pricing, validity and view limits. Batches. Student management: block, reset devices, extend validity, offline enrolment. Coupons. Test builder: questions, options, explanations, negative marking, schedule. Answer evaluation with PDF annotation (marks plus drawn or typed comments saved as JSON). Doubt replies. Announcements. Live class scheduling. Reports and analytics. Referral settings. AI review screens (Wave 3). Roles: admin sees everything, faculty only their assigned batches.

## Frappe fallback reference
`../../ref/frappe-lms/frontend/src/pages/Courses/CourseEditor.vue`, `Batches/*`, `Quizzes.vue`, `Questions.vue`, `AssignmentSubmissions.vue`, `Statistics.vue`, `DataImport.vue`.

## Wave plan
1. `docs/specs/admin-ui.md`: screens, role matrix, destructive actions that need confirmation and an audit log entry.
2. Build against contracts and mock data first. Swap to real interfaces as they publish.
3. Annotation tool: pick a PDF rendering library, store annotations as JSON, keep the original PDF untouched.

## Acceptance
Faculty cannot see other batches in the UI or through direct API calls. Every destructive action (refund, block, delete, device reset) confirms and writes `audit_log`. Course builder reorder persists. Annotation survives reload and renders for the student.

## Watch out
Tables with thousands of rows need server-side pagination and search from day one.
