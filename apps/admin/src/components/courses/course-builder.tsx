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
import type { CALevel, ChaptersRow, CoursesRow, LessonsRow } from '../contracts';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  FileTextIcon,
  GripIcon,
  PlusIcon,
  TrashIcon,
  VideoIcon,
} from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  addChapter,
  addLesson,
  createCourse,
  deleteChapter,
  deleteCourse,
  deleteLesson,
  formatPaiseToInr,
  moveChapter,
  moveLesson,
  reorderChapters,
  reorderLessons,
  toggleCoursePublish,
  toggleLessonFlags,
  updateCourseSettings,
  upsertLessonAssets,
} from '../panel-store';

type PendingConfirm =
  | { readonly kind: 'course'; readonly course: CoursesRow }
  | { readonly kind: 'chapter'; readonly chapter: ChaptersRow }
  | { readonly kind: 'lesson'; readonly lesson: LessonsRow };

function reorderIdsByDrag(
  ids: readonly string[],
  draggedId: string,
  targetId: string,
): readonly string[] {
  const from = ids.indexOf(draggedId);
  const to = ids.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return ids;
  const copy = [...ids];
  const [moved] = copy.splice(from, 1);
  if (!moved) return ids;
  copy.splice(to, 0, moved);
  return copy;
}

export function CourseBuilder(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const [levelFilter, setLevelFilter] = React.useState<'all' | CALevel>('all');
  const [subjectQuery, setSubjectQuery] = React.useState('');

  const filteredCourses = React.useMemo(() => {
    const q = subjectQuery.trim().toLowerCase();
    return state.courses.filter((course) => {
      if (levelFilter !== 'all' && course.level !== levelFilter) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) || (course.subject ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.courses, levelFilter, subjectQuery]);

  const [selectedCourseId, setSelectedCourseId] = React.useState<string>(
    () => state.courses[0]?.id ?? '',
  );
  const selectedCourse =
    filteredCourses.find((c) => c.id === selectedCourseId) ?? filteredCourses[0] ?? null;

  // Course creation state
  const [newCourseTitle, setNewCourseTitle] = React.useState('');
  const [newCourseLevel, setNewCourseLevel] = React.useState<CALevel>('intermediate');
  const [newCourseSubject, setNewCourseSubject] = React.useState('');
  const [newCourseInr, setNewCourseInr] = React.useState('9999');

  // Selected course form state
  const [editTitle, setEditTitle] = React.useState('');
  const [editLevel, setEditLevel] = React.useState<CALevel>('intermediate');
  const [editSubject, setEditSubject] = React.useState('');
  const [editInr, setEditInr] = React.useState('0');
  const [editValidityDays, setEditValidityDays] = React.useState('180');
  const [editViewLimit, setEditViewLimit] = React.useState('3');
  const [editDescription, setEditDescription] = React.useState('');

  React.useEffect(() => {
    if (!selectedCourse) return;
    const meta = state.courseMeta[selectedCourse.id];
    setEditTitle(selectedCourse.title);
    setEditLevel(
      selectedCourse.level === 'foundation' ||
        selectedCourse.level === 'intermediate' ||
        selectedCourse.level === 'final'
        ? selectedCourse.level
        : 'intermediate',
    );
    setEditSubject(selectedCourse.subject ?? '');
    setEditInr(String(Math.round(selectedCourse.price_paise / 100)));
    setEditValidityDays(meta?.defaultValidityDays ? String(meta.defaultValidityDays) : '');
    setEditViewLimit(meta?.defaultViewLimitPerLesson ? String(meta.defaultViewLimitPerLesson) : '');
    setEditDescription(selectedCourse.description ?? '');
  }, [selectedCourse, state.courseMeta]);

  const courseChapters = React.useMemo(
    () =>
      selectedCourse
        ? state.chapters
            .filter((c) => c.course_id === selectedCourse.id)
            .sort((a, b) => a.position - b.position)
        : [],
    [state.chapters, selectedCourse],
  );

  const [newChapterTitle, setNewChapterTitle] = React.useState('');
  const [newLessonTitleByChapter, setNewLessonTitleByChapter] = React.useState<
    Readonly<Record<string, string>>
  >({});

  const [selectedLessonId, setSelectedLessonId] = React.useState<string>('');
  const selectedLesson = React.useMemo(() => {
    const chapterIds = new Set(courseChapters.map((c) => c.id));
    const courseLessons = state.lessons.filter((l) => chapterIds.has(l.chapter_id));
    return courseLessons.find((l) => l.id === selectedLessonId) ?? courseLessons[0] ?? null;
  }, [courseChapters, state.lessons, selectedLessonId]);

  const [videoRefInput, setVideoRefInput] = React.useState('');
  const [pdfRefInput, setPdfRefInput] = React.useState('');
  const [pdfTitleInput, setPdfTitleInput] = React.useState('');

  React.useEffect(() => {
    if (!selectedLesson) {
      setVideoRefInput('');
      setPdfRefInput('');
      setPdfTitleInput('');
      return;
    }
    const assets = state.lessonAssets.filter((a) => a.lesson_id === selectedLesson.id);
    const video = assets.find((a) => a.kind === 'video');
    const pdf = assets.find((a) => a.kind === 'pdf');
    setVideoRefInput(video?.provider_ref ?? '');
    setPdfRefInput(pdf?.provider_ref ?? '');
    setPdfTitleInput(pdf?.title ?? '');
  }, [selectedLesson, state.lessonAssets]);

  const [dragChapterId, setDragChapterId] = React.useState<string | null>(null);
  const [dragLesson, setDragLesson] = React.useState<{
    readonly lessonId: string;
    readonly chapterId: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = React.useState<PendingConfirm | null>(null);

  const handleCreateCourse = (event: React.FormEvent): void => {
    event.preventDefault();
    const inr = Number(newCourseInr);
    const pricePaise = Number.isFinite(inr) && inr >= 0 ? Math.round(inr * 100) : 0;
    updateState((prev) =>
      createCourse(prev, scope.actorId, {
        title: newCourseTitle,
        description: '',
        level: newCourseLevel,
        subject: newCourseSubject,
        pricePaise,
        defaultValidityDays: 180,
        defaultViewLimitPerLesson: 3,
      }),
    );
    setNewCourseTitle('');
    setNewCourseSubject('');
  };

  const handleSaveSettings = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!selectedCourse) return;
    const inr = Number(editInr);
    const pricePaise = Number.isFinite(inr) && inr >= 0 ? Math.round(inr * 100) : 0;
    const valDays = Number(editValidityDays);
    const viewLim = Number(editViewLimit);
    updateState((prev) =>
      updateCourseSettings(prev, scope.actorId, selectedCourse.id, {
        title: editTitle,
        description: editDescription,
        level: editLevel,
        subject: editSubject,
        pricePaise,
        defaultValidityDays:
          editValidityDays.trim() && Number.isFinite(valDays) && valDays > 0
            ? Math.trunc(valDays)
            : null,
        defaultViewLimitPerLesson:
          editViewLimit.trim() && Number.isFinite(viewLim) && viewLim > 0
            ? Math.trunc(viewLim)
            : null,
      }),
    );
  };

  const handleConfirmDelete = (reason: string): void => {
    if (!pendingConfirm) return;
    if (pendingConfirm.kind === 'course') {
      updateState((prev) =>
        deleteCourse(prev, scope.actorId, pendingConfirm.course.id, true, reason),
      );
    } else if (pendingConfirm.kind === 'chapter') {
      updateState((prev) =>
        deleteChapter(prev, scope.actorId, pendingConfirm.chapter.id, true, reason),
      );
    } else {
      updateState((prev) =>
        deleteLesson(prev, scope.actorId, pendingConfirm.lesson.id, true, reason),
      );
    }
    setPendingConfirm(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.courses.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.courses.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.courses.newCourseTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreateCourse}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              value={newCourseTitle}
              onChange={(event) => setNewCourseTitle(event.target.value)}
              placeholder={panelMessages.courses.courseTitlePlaceholder}
              aria-label={panelMessages.courses.courseTitleLabel}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm sm:col-span-2"
            />
            <select
              value={newCourseLevel}
              onChange={(event) => setNewCourseLevel(event.target.value as CALevel)}
              aria-label={panelMessages.courses.levelLabel}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="foundation">{panelMessages.courses.levels.foundation}</option>
              <option value="intermediate">{panelMessages.courses.levels.intermediate}</option>
              <option value="final">{panelMessages.courses.levels.final}</option>
            </select>
            <input
              type="text"
              value={newCourseSubject}
              onChange={(event) => setNewCourseSubject(event.target.value)}
              placeholder={panelMessages.courses.subjectPlaceholder}
              aria-label={panelMessages.courses.subjectLabel}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={newCourseInr}
                onChange={(event) => setNewCourseInr(event.target.value)}
                aria-label={panelMessages.courses.priceInrLabel}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
              <Button type="submit">
                <PlusIcon className="h-4 w-4" />
                <span>{panelMessages.common.create}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <label className="space-y-1 text-xs font-medium text-muted-foreground">
                <span>{panelMessages.courses.levelFilterLabel}</span>
                <select
                  value={levelFilter}
                  onChange={(event) => setLevelFilter(event.target.value as 'all' | CALevel)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                >
                  <option value="all">{panelMessages.common.allOption}</option>
                  <option value="foundation">{panelMessages.courses.levels.foundation}</option>
                  <option value="intermediate">{panelMessages.courses.levels.intermediate}</option>
                  <option value="final">{panelMessages.courses.levels.final}</option>
                </select>
              </label>

              <label className="space-y-1 text-xs font-medium text-muted-foreground">
                <span>{panelMessages.courses.subjectFilterLabel}</span>
                <input
                  type="text"
                  value={subjectQuery}
                  onChange={(event) => setSubjectQuery(event.target.value)}
                  placeholder={panelMessages.common.searchPlaceholder}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                />
              </label>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {filteredCourses.length === 0 ? (
              <EmptyState
                compact
                title={panelMessages.courses.emptyTitle}
                description={panelMessages.courses.emptyDescription}
              />
            ) : (
              filteredCourses.map((course) => {
                const isSelected = selectedCourse?.id === course.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`w-full rounded-md border p-3 text-left transition-colors ${
                      isSelected ? 'border-primary bg-primary/5' : 'hover:bg-secondary/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{course.title}</span>
                      <Badge variant={course.published ? 'default' : 'secondary'}>
                        {course.published
                          ? panelMessages.common.published
                          : panelMessages.common.draft}
                      </Badge>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="uppercase">{course.level}</span>
                      <span>·</span>
                      <span>{course.subject ?? 'General'}</span>
                      <span>·</span>
                      <span className="font-medium text-foreground">
                        {formatPaiseToInr(course.price_paise)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-8">
          {selectedCourse ? (
            <>
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>{selectedCourse.title}</CardTitle>
                    <CardDescription>
                      {formatPaiseToInr(selectedCourse.price_paise)} ({selectedCourse.price_paise}{' '}
                      paise)
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateState((prev) =>
                          toggleCoursePublish(prev, scope.actorId, selectedCourse.id),
                        )
                      }
                    >
                      {selectedCourse.published
                        ? panelMessages.courses.unpublishCourse
                        : panelMessages.courses.publishCourse}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setPendingConfirm({ kind: 'course', course: selectedCourse })}
                    >
                      <TrashIcon className="h-4 w-4" />
                      <span>{panelMessages.courses.deleteCourse}</span>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveSettings} className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.courses.courseTitleLabel}</span>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(event) => setEditTitle(event.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.courses.subjectLabel}</span>
                        <input
                          type="text"
                          value={editSubject}
                          onChange={(event) => setEditSubject(event.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.courses.levelLabel}</span>
                        <select
                          value={editLevel}
                          onChange={(event) => setEditLevel(event.target.value as CALevel)}
                          className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                        >
                          <option value="foundation">
                            {panelMessages.courses.levels.foundation}
                          </option>
                          <option value="intermediate">
                            {panelMessages.courses.levels.intermediate}
                          </option>
                          <option value="final">{panelMessages.courses.levels.final}</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.courses.priceInrLabel}</span>
                        <input
                          type="number"
                          min={0}
                          value={editInr}
                          onChange={(event) => setEditInr(event.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.courses.validityDaysLabel}</span>
                        <input
                          type="number"
                          min={1}
                          value={editValidityDays}
                          onChange={(event) => setEditValidityDays(event.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-medium">
                        <span>{panelMessages.courses.viewLimitLabel}</span>
                        <input
                          type="number"
                          min={1}
                          value={editViewLimit}
                          onChange={(event) => setEditViewLimit(event.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        />
                      </label>
                    </div>
                    <label className="block space-y-1 text-xs font-medium">
                      <span>{panelMessages.courses.descriptionLabel}</span>
                      <textarea
                        rows={2}
                        value={editDescription}
                        onChange={(event) => setEditDescription(event.target.value)}
                        className="w-full rounded-md border border-input bg-background p-2.5 text-sm"
                      />
                    </label>
                    <Button type="submit" size="sm">
                      {panelMessages.courses.saveCourseSettings}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{panelMessages.courses.hierarchyTitle}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newChapterTitle}
                      onChange={(event) => setNewChapterTitle(event.target.value)}
                      placeholder={panelMessages.courses.addChapterPlaceholder}
                      className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        updateState((prev) => addChapter(prev, selectedCourse.id, newChapterTitle));
                        setNewChapterTitle('');
                      }}
                    >
                      <PlusIcon className="h-4 w-4" />
                      <span>{panelMessages.courses.addChapterButton}</span>
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {courseChapters.map((chapter, chapterIndex) => {
                      const chapterLessons = state.lessons
                        .filter((l) => l.chapter_id === chapter.id)
                        .sort((a, b) => a.position - b.position);
                      const lessonDraft = newLessonTitleByChapter[chapter.id] ?? '';

                      return (
                        <div
                          key={chapter.id}
                          draggable
                          onDragStart={() => setDragChapterId(chapter.id)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={() => {
                            if (!dragChapterId || dragChapterId === chapter.id) return;
                            const nextIds = reorderIdsByDrag(
                              courseChapters.map((c) => c.id),
                              dragChapterId,
                              chapter.id,
                            );
                            updateState((prev) =>
                              reorderChapters(prev, selectedCourse.id, nextIds),
                            );
                            setDragChapterId(null);
                          }}
                          className="rounded-md border bg-secondary/20 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <GripIcon className="h-4 w-4 cursor-grab text-muted-foreground" />
                              <span className="text-xs font-semibold text-muted-foreground">
                                Ch {chapterIndex + 1}
                              </span>
                              <span className="font-medium text-foreground">{chapter.title}</span>
                            </div>

                            <div className="flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={panelMessages.courses.moveUp}
                                disabled={chapterIndex === 0}
                                onClick={() =>
                                  updateState((prev) =>
                                    moveChapter(prev, selectedCourse.id, chapter.id, 'up'),
                                  )
                                }
                              >
                                <ArrowUpIcon className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={panelMessages.courses.moveDown}
                                disabled={chapterIndex === courseChapters.length - 1}
                                onClick={() =>
                                  updateState((prev) =>
                                    moveChapter(prev, selectedCourse.id, chapter.id, 'down'),
                                  )
                                }
                              >
                                <ArrowDownIcon className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={panelMessages.courses.deleteChapter}
                                onClick={() => setPendingConfirm({ kind: 'chapter', chapter })}
                              >
                                <TrashIcon className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>

                          <div className="mt-3 space-y-2 pl-2 sm:pl-5">
                            {chapterLessons.map((lesson, lessonIndex) => {
                              const isActiveLesson = selectedLesson?.id === lesson.id;
                              return (
                                <div
                                  key={lesson.id}
                                  draggable
                                  onDragStart={() =>
                                    setDragLesson({ lessonId: lesson.id, chapterId: chapter.id })
                                  }
                                  onDragOver={(event) => event.preventDefault()}
                                  onDrop={() => {
                                    if (
                                      !dragLesson ||
                                      dragLesson.chapterId !== chapter.id ||
                                      dragLesson.lessonId === lesson.id
                                    ) {
                                      return;
                                    }
                                    const nextIds = reorderIdsByDrag(
                                      chapterLessons.map((l) => l.id),
                                      dragLesson.lessonId,
                                      lesson.id,
                                    );
                                    updateState((prev) =>
                                      reorderLessons(prev, chapter.id, nextIds),
                                    );
                                    setDragLesson(null);
                                  }}
                                  className={`flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card px-3 py-2 ${
                                    isActiveLesson ? 'border-primary ring-1 ring-primary' : ''
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setSelectedLessonId(lesson.id)}
                                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                  >
                                    <GripIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                    <span className="truncate text-sm font-medium">
                                      {chapterIndex + 1}.{lessonIndex + 1} {lesson.title}
                                    </span>
                                    {lesson.is_preview ? (
                                      <Badge variant="accent">
                                        {panelMessages.courses.previewBadge}
                                      </Badge>
                                    ) : null}
                                    <Badge variant={lesson.published ? 'outline' : 'secondary'}>
                                      {lesson.published
                                        ? panelMessages.common.published
                                        : panelMessages.common.draft}
                                    </Badge>
                                  </button>

                                  <div className="flex flex-wrap items-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() =>
                                        updateState((prev) =>
                                          toggleLessonFlags(prev, lesson.id, {
                                            is_preview: !lesson.is_preview,
                                          }),
                                        )
                                      }
                                    >
                                      {panelMessages.courses.togglePreview}
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      aria-label={panelMessages.courses.moveUp}
                                      disabled={lessonIndex === 0}
                                      onClick={() =>
                                        updateState((prev) =>
                                          moveLesson(prev, chapter.id, lesson.id, 'up'),
                                        )
                                      }
                                    >
                                      <ArrowUpIcon className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      aria-label={panelMessages.courses.moveDown}
                                      disabled={lessonIndex === chapterLessons.length - 1}
                                      onClick={() =>
                                        updateState((prev) =>
                                          moveLesson(prev, chapter.id, lesson.id, 'down'),
                                        )
                                      }
                                    >
                                      <ArrowDownIcon className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      aria-label={panelMessages.courses.deleteLesson}
                                      onClick={() => setPendingConfirm({ kind: 'lesson', lesson })}
                                    >
                                      <TrashIcon className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}

                            <div className="flex gap-2 pt-1">
                              <input
                                type="text"
                                value={lessonDraft}
                                onChange={(event) =>
                                  setNewLessonTitleByChapter((prev) => ({
                                    ...prev,
                                    [chapter.id]: event.target.value,
                                  }))
                                }
                                placeholder={panelMessages.courses.addLessonPlaceholder}
                                className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  updateState((prev) => addLesson(prev, chapter.id, lessonDraft));
                                  setNewLessonTitleByChapter((prev) => ({
                                    ...prev,
                                    [chapter.id]: '',
                                  }));
                                }}
                              >
                                {panelMessages.courses.addLessonButton}
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {selectedLesson ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {panelMessages.courses.assetsTitle}: {selectedLesson.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs font-medium">
                        <span className="flex items-center gap-1.5">
                          <VideoIcon className="h-3.5 w-3.5" />
                          <span>{panelMessages.courses.videoRefLabel}</span>
                        </span>
                        <input
                          type="text"
                          value={videoRefInput}
                          onChange={(event) => setVideoRefInput(event.target.value)}
                          placeholder={panelMessages.courses.videoRefPlaceholder}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-mono"
                        />
                      </label>

                      <label className="space-y-1 text-xs font-medium">
                        <span className="flex items-center gap-1.5">
                          <FileTextIcon className="h-3.5 w-3.5" />
                          <span>{panelMessages.courses.pdfRefLabel}</span>
                        </span>
                        <input
                          type="text"
                          value={pdfRefInput}
                          onChange={(event) => setPdfRefInput(event.target.value)}
                          placeholder={panelMessages.courses.pdfRefPlaceholder}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-mono"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 py-2 text-xs font-medium hover:bg-secondary/40">
                        <span>{panelMessages.courses.uploadPdfPlaceholder}</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
                            setPdfRefInput(`notes/${selectedCourse.level}/${cleanName}`);
                            if (!pdfTitleInput) {
                              setPdfTitleInput(file.name.replace(/\.pdf$/i, ''));
                            }
                          }}
                        />
                      </label>
                      <Button
                        size="sm"
                        onClick={() =>
                          updateState((prev) =>
                            upsertLessonAssets(prev, selectedLesson.id, {
                              videoRef: videoRefInput,
                              pdfRef: pdfRefInput,
                              pdfTitle: pdfTitleInput,
                            }),
                          )
                        }
                      >
                        {panelMessages.courses.saveAssetsButton}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <ConfirmActionModal
        open={pendingConfirm !== null}
        title={
          pendingConfirm?.kind === 'course'
            ? panelMessages.courses.deleteCourseConfirmTitle
            : pendingConfirm?.kind === 'chapter'
              ? panelMessages.courses.deleteChapterConfirmTitle
              : panelMessages.courses.deleteLessonConfirmTitle
        }
        description={
          pendingConfirm?.kind === 'course'
            ? panelMessages.courses.deleteCourseConfirmBody
            : pendingConfirm?.kind === 'chapter'
              ? panelMessages.courses.deleteChapterConfirmBody
              : panelMessages.courses.deleteLessonConfirmBody
        }
        targetSummary={
          pendingConfirm?.kind === 'course'
            ? pendingConfirm.course.title
            : pendingConfirm?.kind === 'chapter'
              ? pendingConfirm.chapter.title
              : (pendingConfirm?.lesson.title ?? '')
        }
        confirmLabel={panelMessages.common.delete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
