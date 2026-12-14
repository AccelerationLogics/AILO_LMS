import { z } from 'zod';

export const ResourceAccessRequest = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('course'), courseId: z.uuid() }),
  z.object({ kind: z.literal('lesson'), lessonId: z.uuid() }),
  z.object({ kind: z.literal('quiz'), quizId: z.uuid() }),
  z.object({ kind: z.literal('batch'), batchId: z.uuid() }),
]);
export type ResourceAccessRequest = z.infer<typeof ResourceAccessRequest>;

export const CreateOrderRequest = z
  .object({
    courseId: z.uuid().optional(),
    batchId: z.uuid().optional(),
    couponCode: z.string().optional(),
  })
  .refine((v) => !!v.courseId !== !!v.batchId, 'Supply one course or batch');
export type CreateOrderRequest = z.infer<typeof CreateOrderRequest>;

export const StartAttemptRequest = z.object({ quizId: z.uuid() });
export type StartAttemptRequest = z.infer<typeof StartAttemptRequest>;
export const SaveAnswersRequest = z.object({
  attemptId: z.uuid(),
  answers: z.array(z.object({ questionId: z.uuid(), selectedOptionIds: z.array(z.uuid()) })),
});
export type SaveAnswersRequest = z.infer<typeof SaveAnswersRequest>;
export const SubmitAttemptRequest = z.object({ attemptId: z.uuid() });
export type SubmitAttemptRequest = z.infer<typeof SubmitAttemptRequest>;
export const EvaluationRequest = z.object({
  submissionId: z.uuid(),
  marks: z.number().int().nonnegative(),
  comments: z.string().optional(),
  annotation: z.record(z.string(), z.unknown()),
});
export type EvaluationRequest = z.infer<typeof EvaluationRequest>;
export const NotificationPreferenceRequest = z.object({
  email: z.boolean(),
  whatsapp: z.boolean(),
  webPush: z.boolean(),
});
export type NotificationPreferenceRequest = z.infer<typeof NotificationPreferenceRequest>;
export const PageRequest = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(20),
});
export type PageRequest = z.infer<typeof PageRequest>;
