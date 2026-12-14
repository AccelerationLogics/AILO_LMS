# Licence notes

Frappe LMS is the only behaviour reference. EaseLMS may be read for general Next.js and Supabase patterns, but its code must not be imported. Record any Frappe-derived module here and review the AGPL-3.0 obligations before release.

Not legal advice. Get a lawyer's opinion before reselling this as a product.

Keep a list here of every module translated from the reference, with the reference path.

| Our module                                                                | Reference path                                                                                                                                              | Agent |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `apps/web/src/components/learn/student-dashboard-view.tsx`                | `../../ref/frappe-lms/frontend/src/pages/Home/StudentHome.vue`, `ResumeCard.vue`                                                                            | G2    |
| `apps/web/src/components/learn/course-catalogue-view.tsx`                 | `../../ref/frappe-lms/frontend/src/pages/Courses/Courses.vue`, `frontend/src/components/CourseCard.vue`                                                     | G2    |
| `apps/web/src/components/learn/course-detail-view.tsx`                    | `../../ref/frappe-lms/frontend/src/pages/Courses/CourseDetail.vue`, `CoursePage.vue`, `CourseOverview.vue`, `frontend/src/components/CourseCardOverlay.vue` | G2    |
| `apps/web/src/components/learn/lesson-player-view.tsx`, `watch-events.ts` | `../../ref/frappe-lms/frontend/src/pages/Lesson.vue`                                                                                                        | G2    |
| `apps/web/src/components/learn/checkout-view.tsx`, `pricing.ts`           | `../../ref/frappe-lms/frontend/src/pages/Billing.vue`, `frontend/src/utils/indianStates.ts`, `lms/lms/payments.py`, `lms/lms/utils.py`                      | G2    |
| `apps/web/src/components/learn/profile-view.tsx`                          | `../../ref/frappe-lms/frontend/src/pages/Profile.vue`                                                                                                       | G2    |
