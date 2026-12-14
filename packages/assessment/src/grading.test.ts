import { describe, expect, it } from 'vitest';
import { gradeAttempt, type GradeInput } from './grading.js';

const questions: GradeInput['questions'] = [
  { id: 'q1', optionIds: ['a', 'b'], correctOptionIds: ['a'], marks: 2 },
  { id: 'q2', optionIds: ['c', 'd', 'e'], correctOptionIds: ['c', 'e'], marks: 3 },
];

describe('Frappe-derived grading', () => {
  it('uses exact option sets and negative marks, with skipped questions scoring zero', () => {
    const result = gradeAttempt({
      questions,
      answers: [{ questionId: 'q1', selectedOptionIds: ['b'] }],
      negativeMarks: 1,
      passingPercent: 50,
    });
    expect(result).toMatchObject({ score: 0, maxScore: 5, percentage: 0, passed: false });
    expect(result.outcomes).toEqual([
      { questionId: 'q1', earned: -1, correct: false, skipped: false },
      { questionId: 'q2', earned: 0, correct: false, skipped: true },
    ]);
  });

  it('clamps a negative total to zero like Frappe submission validation', () => {
    const result = gradeAttempt({
      questions,
      answers: [
        { questionId: 'q1', selectedOptionIds: ['b'] },
        { questionId: 'q2', selectedOptionIds: ['d'] },
      ],
      negativeMarks: 3,
      passingPercent: 1,
    });
    expect(result).toMatchObject({ score: 0, percentage: 0, passed: false });
  });

  it('grades multiple selections independent of order and calculates pass percentage', () => {
    const result = gradeAttempt({
      questions,
      answers: [
        { questionId: 'q1', selectedOptionIds: ['a'] },
        { questionId: 'q2', selectedOptionIds: ['e', 'c'] },
      ],
      negativeMarks: 1,
      passingPercent: 70,
    });
    expect(result).toMatchObject({ score: 5, maxScore: 5, percentage: 100, passed: true });
  });

  it('rejects forged question/option IDs and repeated answers', () => {
    const base = { questions, negativeMarks: 1, passingPercent: 70 };
    expect(() =>
      gradeAttempt({ ...base, answers: [{ questionId: 'fake', selectedOptionIds: ['a'] }] }),
    ).toThrow('invalid-answer');
    expect(() =>
      gradeAttempt({ ...base, answers: [{ questionId: 'q1', selectedOptionIds: ['fake'] }] }),
    ).toThrow('invalid-answer');
    expect(() =>
      gradeAttempt({
        ...base,
        answers: [
          { questionId: 'q1', selectedOptionIds: ['a'] },
          { questionId: 'q1', selectedOptionIds: ['b'] },
        ],
      }),
    ).toThrow('invalid-answer');
  });
});
