'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@ca/ui';
import { ConfirmActionModal } from '../confirm-modal';
import type { QuizzesRow } from '../contracts';
import { PlusIcon, TrashIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  addQuestionToQuiz,
  createQuiz,
  deleteQuestionFromQuiz,
  deleteQuiz,
  formatUtcTimestamp,
  toggleQuizPublish,
} from '../panel-store';

type ExamPendingDelete =
  | { readonly kind: 'quiz'; readonly quiz: QuizzesRow }
  | {
      readonly kind: 'question';
      readonly quizId: string;
      readonly questionId: string;
      readonly prompt: string;
    };

export function ExamsPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const [selectedQuizId, setSelectedQuizId] = React.useState(() => state.quizzes[0]?.id ?? '');
  const selectedQuiz =
    state.quizzes.find((q) => q.id === selectedQuizId) ?? state.quizzes[0] ?? null;

  const [testTitle, setTestTitle] = React.useState('');
  const [courseId, setCourseId] = React.useState(() => state.courses[0]?.id ?? '');
  const [kind, setKind] = React.useState<'quiz' | 'mock'>('mock');
  const [durationMinutes, setDurationMinutes] = React.useState('180');
  const [passingPercent, setPassingPercent] = React.useState('40');
  const [negativeMarks, setNegativeMarks] = React.useState('1');
  const [maxAttempts, setMaxAttempts] = React.useState('2');
  const [startsAt, setStartsAt] = React.useState('2027-01-15T04:30:00.000Z');
  const [endsAt, setEndsAt] = React.useState('2027-01-15T16:30:00.000Z');
  const [enforceFullscreen, setEnforceFullscreen] = React.useState(true);
  const [maxViolations, setMaxViolations] = React.useState('3');
  const [shuffleQuestions, setShuffleQuestions] = React.useState(true);
  const [showAnswers, setShowAnswers] = React.useState(true);

  const [questionBody, setQuestionBody] = React.useState('');
  const [questionKind, setQuestionKind] = React.useState<'single' | 'multiple'>('single');
  const [questionMarks, setQuestionMarks] = React.useState('2');
  const [explanation, setExplanation] = React.useState('');
  const [options, setOptions] = React.useState<
    Array<{ readonly body: string; readonly isCorrect: boolean }>
  >([
    { body: '', isCorrect: true },
    { body: '', isCorrect: false },
    { body: '', isCorrect: false },
    { body: '', isCorrect: false },
  ]);

  const [pendingDelete, setPendingDelete] = React.useState<ExamPendingDelete | null>(null);

  const quizMappings = React.useMemo(
    () =>
      selectedQuiz
        ? state.quizQuestions
            .filter((qq) => qq.quiz_id === selectedQuiz.id)
            .sort((a, b) => a.position - b.position)
        : [],
    [state.quizQuestions, selectedQuiz],
  );

  const handleCreateQuiz = (event: React.FormEvent): void => {
    event.preventDefault();
    updateState((prev) =>
      createQuiz(prev, scope.actorId, {
        courseId,
        title: testTitle,
        kind,
        durationMinutes: Number(durationMinutes) || 60,
        maxAttempts: Number(maxAttempts) || 1,
        passingPercent: Number(passingPercent) || 40,
        negativeMarks: Number(negativeMarks) || 0,
        shuffleQuestions,
        showAnswersAfterClose: showAnswers,
        enforceFullscreen,
        maxViolations: enforceFullscreen ? Number(maxViolations) || 3 : null,
        startsAt: startsAt.trim() || null,
        endsAt: endsAt.trim() || null,
      }),
    );
    setTestTitle('');
  };

  const handleAddQuestion = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!selectedQuiz) return;
    updateState((prev) =>
      addQuestionToQuiz(prev, selectedQuiz.id, {
        body: questionBody,
        kind: questionKind,
        explanation,
        marks: Number(questionMarks) || 1,
        options,
      }),
    );
    setQuestionBody('');
    setExplanation('');
    setOptions([
      { body: '', isCorrect: true },
      { body: '', isCorrect: false },
      { body: '', isCorrect: false },
      { body: '', isCorrect: false },
    ]);
  };

  const handleConfirmDelete = (reason: string): void => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'quiz') {
      updateState((prev) => deleteQuiz(prev, scope.actorId, pendingDelete.quiz.id, true, reason));
    } else {
      updateState((prev) =>
        deleteQuestionFromQuiz(
          prev,
          scope.actorId,
          pendingDelete.quizId,
          pendingDelete.questionId,
          true,
          reason,
        ),
      );
    }
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.exams.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.exams.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.exams.newTestTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateQuiz} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs font-medium lg:col-span-2">
                <span>{panelMessages.exams.testTitleLabel}</span>
                <input
                  type="text"
                  value={testTitle}
                  onChange={(event) => setTestTitle(event.target.value)}
                  placeholder={panelMessages.exams.testTitlePlaceholder}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.courseLabel}</span>
                <select
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.kindLabel}</span>
                <select
                  value={kind}
                  onChange={(event) => setKind(event.target.value as 'quiz' | 'mock')}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="mock">{panelMessages.exams.kindMock}</option>
                  <option value="quiz">{panelMessages.exams.kindQuiz}</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.durationMinutesLabel}</span>
                <input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.passingPercentLabel}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={passingPercent}
                  onChange={(event) => setPassingPercent(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.negativeMarksLabel}</span>
                <input
                  type="number"
                  min={0}
                  value={negativeMarks}
                  onChange={(event) => setNegativeMarks(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.maxAttemptsLabel}</span>
                <input
                  type="number"
                  min={1}
                  value={maxAttempts}
                  onChange={(event) => setMaxAttempts(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.startsAtLabel}</span>
                <input
                  type="text"
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2 text-xs font-mono"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.exams.endsAtLabel}</span>
                <input
                  type="text"
                  value={endsAt}
                  onChange={(event) => setEndsAt(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2 text-xs font-mono"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={enforceFullscreen}
                  onChange={(event) => setEnforceFullscreen(event.target.checked)}
                />
                <span>{panelMessages.exams.enforceFullscreenLabel}</span>
              </label>
              {enforceFullscreen ? (
                <label className="flex items-center gap-2">
                  <span>{panelMessages.exams.maxViolationsLabel}</span>
                  <input
                    type="number"
                    min={0}
                    value={maxViolations}
                    onChange={(event) => setMaxViolations(event.target.value)}
                    className="h-8 w-16 rounded-md border border-input bg-background px-2 text-xs"
                  />
                </label>
              ) : null}
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(event) => setShuffleQuestions(event.target.checked)}
                />
                <span>{panelMessages.exams.shuffleLabel}</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showAnswers}
                  onChange={(event) => setShowAnswers(event.target.checked)}
                />
                <span>{panelMessages.exams.showAnswersLabel}</span>
              </label>
              <Button type="submit" size="sm" className="ml-auto">
                <PlusIcon className="h-4 w-4" />
                <span>{panelMessages.exams.createTestButton}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">{panelMessages.exams.questionBankTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.quizzes.length === 0 ? (
              <EmptyState
                compact
                title={panelMessages.exams.emptyTitle}
                description={panelMessages.exams.emptyDescription}
              />
            ) : (
              state.quizzes.map((quiz) => {
                const isSelected = selectedQuiz?.id === quiz.id;
                const qCount = state.quizQuestions.filter((qq) => qq.quiz_id === quiz.id).length;
                return (
                  <div
                    key={quiz.id}
                    className={`rounded-md border p-3 ${
                      isSelected ? 'border-primary bg-primary/5' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedQuizId(quiz.id)}
                      className="w-full text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-foreground">{quiz.title}</span>
                        <Badge variant={quiz.kind === 'mock' ? 'accent' : 'outline'}>
                          {quiz.kind}
                        </Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span>{Math.round((quiz.duration_seconds ?? 0) / 60)} min</span>
                        <span>·</span>
                        <span>-{quiz.negative_marks} neg</span>
                        <span>·</span>
                        <span>{qCount} Qs</span>
                        {quiz.enforce_fullscreen ? (
                          <>
                            <span>·</span>
                            <span>Max {quiz.max_violations ?? 0} violations</span>
                          </>
                        ) : null}
                      </div>
                      {quiz.starts_at ? (
                        <div className="mt-1 text-xs text-muted-foreground">
                          {formatUtcTimestamp(quiz.starts_at)}
                        </div>
                      ) : null}
                    </button>

                    <div className="mt-2 flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateState((prev) => toggleQuizPublish(prev, quiz.id))}
                      >
                        {quiz.published
                          ? panelMessages.common.published
                          : panelMessages.common.draft}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setPendingDelete({ kind: 'quiz', quiz })}
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {selectedQuiz ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{selectedQuiz.title}</CardTitle>
                  <CardDescription>
                    Pass {selectedQuiz.passing_percent}% · Negative {selectedQuiz.negative_marks} ·
                    Attempts {selectedQuiz.max_attempts}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {quizMappings.map((mapping, idx) => {
                    const question = state.questions.find((q) => q.id === mapping.question_id);
                    if (!question) return null;
                    const qOptions = state.options
                      .filter((o) => o.question_id === question.id)
                      .sort((a, b) => a.position - b.position);

                    return (
                      <div key={question.id} className="rounded-md border p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="text-sm font-medium text-foreground">
                              Q{idx + 1}. {question.body}
                            </div>
                            <div className="flex gap-2 text-xs text-muted-foreground">
                              <Badge variant="outline">{question.kind}</Badge>
                              <span>{mapping.marks} marks</span>
                            </div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={panelMessages.common.delete}
                            onClick={() =>
                              setPendingDelete({
                                kind: 'question',
                                quizId: selectedQuiz.id,
                                questionId: question.id,
                                prompt: question.body,
                              })
                            }
                          >
                            <TrashIcon className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>

                        <ul className="mt-2 space-y-1 text-xs">
                          {qOptions.map((opt) => (
                            <li
                              key={opt.id}
                              className={`rounded px-2 py-1 ${
                                opt.is_correct
                                  ? 'bg-primary/10 font-medium text-foreground'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {opt.is_correct ? '✓ ' : '• '}
                              {opt.body}
                            </li>
                          ))}
                        </ul>

                        {question.explanation ? (
                          <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">
                            {question.explanation}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {panelMessages.exams.addQuestionTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddQuestion} className="space-y-3">
                    <label className="block space-y-1 text-xs font-medium">
                      <span>{panelMessages.exams.questionBodyLabel}</span>
                      <textarea
                        rows={2}
                        value={questionBody}
                        onChange={(event) => setQuestionBody(event.target.value)}
                        placeholder={panelMessages.exams.questionBodyPlaceholder}
                        className="w-full rounded-md border border-input bg-background p-2.5 text-sm"
                      />
                    </label>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.exams.questionKindLabel}</span>
                        <select
                          value={questionKind}
                          onChange={(event) =>
                            setQuestionKind(event.target.value as 'single' | 'multiple')
                          }
                          className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                        >
                          <option value="single">{panelMessages.exams.kindSingle}</option>
                          <option value="multiple">{panelMessages.exams.kindMultiple}</option>
                        </select>
                      </label>

                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.exams.marksLabel}</span>
                        <input
                          type="number"
                          min={1}
                          value={questionMarks}
                          onChange={(event) => setQuestionMarks(event.target.value)}
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        />
                      </label>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium">{panelMessages.exams.optionsLabel}</div>
                      {options.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={opt.isCorrect}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setOptions((prev) =>
                                prev.map((entry, i) => {
                                  if (questionKind === 'single') {
                                    return { ...entry, isCorrect: i === idx ? checked : false };
                                  }
                                  return i === idx ? { ...entry, isCorrect: checked } : entry;
                                }),
                              );
                            }}
                          />
                          <input
                            type="text"
                            value={opt.body}
                            onChange={(event) => {
                              const nextBody = event.target.value;
                              setOptions((prev) =>
                                prev.map((entry, i) =>
                                  i === idx ? { ...entry, body: nextBody } : entry,
                                ),
                              );
                            }}
                            placeholder={`Option ${idx + 1}`}
                            className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                          />
                        </div>
                      ))}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setOptions((prev) => [...prev, { body: '', isCorrect: false }])
                        }
                      >
                        {panelMessages.exams.addOptionButton}
                      </Button>
                    </div>

                    <label className="block space-y-1 text-xs font-medium">
                      <span>{panelMessages.exams.explanationLabel}</span>
                      <input
                        type="text"
                        value={explanation}
                        onChange={(event) => setExplanation(event.target.value)}
                        placeholder={panelMessages.exams.explanationPlaceholder}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      />
                    </label>

                    <Button type="submit" size="sm">
                      {panelMessages.exams.saveQuestionButton}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>

      <ConfirmActionModal
        open={pendingDelete !== null}
        title={
          pendingDelete?.kind === 'quiz'
            ? panelMessages.exams.deleteTestConfirmTitle
            : panelMessages.exams.deleteQuestionConfirmTitle
        }
        description={
          pendingDelete?.kind === 'quiz'
            ? panelMessages.exams.deleteTestConfirmBody
            : panelMessages.exams.deleteQuestionConfirmBody
        }
        targetSummary={
          pendingDelete?.kind === 'quiz' ? pendingDelete.quiz.title : (pendingDelete?.prompt ?? '')
        }
        confirmLabel={panelMessages.common.delete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
