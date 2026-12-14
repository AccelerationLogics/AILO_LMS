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
| `apps/web/src/components/exam/attempt-engine.ts`, `exam-player-client.tsx`, `result-review-client.tsx` | `../../ref/frappe-lms/frontend/src/pages/QuizPage.vue`, `QuizSubmission.vue`; `frontend/src/components/Quiz.vue`; `lms/lms/doctype/lms_quiz/lms_quiz.py` | G3 |
| `apps/web/src/components/exam/assignments-list-client.tsx`, `assignment-detail-client.tsx` | `../../ref/frappe-lms/frontend/src/pages/Assignments.vue`, `AssignmentSubmission.vue`; `frontend/src/components/Assignment.vue` | G3 |
| `apps/web/src/components/exam/doubts-client.tsx` | `../../ref/frappe-lms/frontend/src/components/Discussions.vue`, `DiscussionReplies.vue` | G3 |
| `apps/admin/src/components/courses/` | `../../ref/frappe-lms/frontend/src/pages/Courses/CourseEditor.vue`, `CourseForm.vue`, `LessonForm.vue`; `frontend/src/components/CourseOutline.vue` | G4 |
| `apps/admin/src/components/batches/` | `../../ref/frappe-lms/frontend/src/pages/Batches/Batches.vue`, `BatchDetail.vue`, `BatchForm.vue` | G4 |
| `apps/admin/src/components/exams/` | `../../ref/frappe-lms/frontend/src/pages/Quizzes.vue`, `Questions.vue`; `frontend/src/components/Quiz/QuestionDialog.vue` | G4 |
| `apps/admin/src/components/evaluations/` | `../../ref/frappe-lms/frontend/src/pages/AssignmentSubmissions.vue`, `AssignmentSubmission.vue`; `frontend/src/components/Assignment.vue` | G4 |
| `apps/admin/src/components/reports/` | `../../ref/frappe-lms/frontend/src/pages/Statistics.vue` | G4 |
| `apps/admin/src/components/students/` | `../../ref/frappe-lms/frontend/src/pages/DataImport.vue` | G4 |
| `packages/payments/src/quote.ts` | `../../ref/frappe-lms/lms/lms/utils.py:get_order_summary`, `apply_gst`; `lms/lms/payments.py` | C3 |
| `packages/assessment/src/grading.ts` | `../../ref/frappe-lms/lms/lms/doctype/lms_quiz/lms_quiz.py:process_results`, `verify_answer`; `lms/lms/doctype/lms_quiz_submission/lms_quiz_submission.py:validate_marks` | C4 |
| `packages/integrations/src/live-class.ts` | `../../ref/frappe-lms/lms/lms/doctype/lms_live_class/` and its batch access behaviour | C5 |
