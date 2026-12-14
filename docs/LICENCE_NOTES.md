# Licence notes

Frappe LMS and EaseLMS are both AGPL-3.0. Code we write by reading and translating their behaviour should be treated as a derivative work. If this product is served to users, plan to make its source available to those users.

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
