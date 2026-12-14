/** Answer keys must be loaded by a trusted grading worker, never sent to the browser. */
export interface QuestionKey {
  id: string;
  optionIds: readonly string[];
  correctOptionIds: readonly string[];
  marks: number;
}

export interface SubmittedAnswer {
  questionId: string;
  selectedOptionIds: readonly string[];
}

export interface GradeInput {
  questions: readonly QuestionKey[];
  answers: readonly SubmittedAnswer[];
  negativeMarks: number;
  passingPercent: number;
}

export interface GradeResult {
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  outcomes: readonly { questionId: string; earned: number; correct: boolean; skipped: boolean }[];
}

function validNonnegativeInt(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Exact-set marking for single or multiple-choice answers, with Frappe's zero floor. */
export function gradeAttempt(input: GradeInput): GradeResult {
  if (
    !validNonnegativeInt(input.negativeMarks) ||
    !Number.isFinite(input.passingPercent) ||
    input.passingPercent < 0 ||
    input.passingPercent > 100
  )
    throw new Error('invalid-grading-settings');
  const keys = new Map<string, QuestionKey>();
  for (const question of input.questions) {
    if (keys.has(question.id) || !validNonnegativeInt(question.marks))
      throw new Error('invalid-question-key');
    const options = new Set(question.optionIds);
    const correct = new Set(question.correctOptionIds);
    if (
      options.size !== question.optionIds.length ||
      !correct.size ||
      correct.size !== question.correctOptionIds.length ||
      [...correct].some((id) => !options.has(id))
    )
      throw new Error('invalid-question-key');
    keys.set(question.id, question);
  }
  const answers = new Map<string, readonly string[]>();
  for (const answer of input.answers) {
    const key = keys.get(answer.questionId);
    if (!key || answers.has(answer.questionId)) throw new Error('invalid-answer');
    if (
      new Set(answer.selectedOptionIds).size !== answer.selectedOptionIds.length ||
      answer.selectedOptionIds.some((id) => !key.optionIds.includes(id))
    )
      throw new Error('invalid-answer');
    answers.set(answer.questionId, answer.selectedOptionIds);
  }
  let rawScore = 0;
  let maxScore = 0;
  const outcomes = input.questions.map((question) => {
    maxScore += question.marks;
    const selected = answers.get(question.id) ?? [];
    if (!selected.length)
      return { questionId: question.id, earned: 0, correct: false, skipped: true };
    const expected = new Set(question.correctOptionIds);
    const correct = selected.length === expected.size && selected.every((id) => expected.has(id));
    const earned = correct ? question.marks : -input.negativeMarks;
    rawScore += earned;
    return { questionId: question.id, earned, correct, skipped: false };
  });
  if (!validNonnegativeInt(maxScore) || !Number.isSafeInteger(rawScore))
    throw new Error('marks-overflow');
  const score = Math.max(0, rawScore);
  const percentage = maxScore === 0 ? 0 : (score / maxScore) * 100;
  return {
    score,
    maxScore,
    percentage,
    passed: maxScore > 0 && percentage >= input.passingPercent,
    outcomes,
  };
}
