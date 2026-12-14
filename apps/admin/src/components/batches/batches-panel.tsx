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
import { PlusIcon, TrashIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  assignCourseToBatch,
  assignFacultyToBatch,
  createBatch,
  formatPaiseToInr,
  formatUtcTimestamp,
  getVisibleBatches,
  removeCourseFromBatch,
  removeFacultyFromBatch,
  toggleBatchPublish,
} from '../panel-store';

export function BatchesPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const isAdmin = scope.role === 'admin';
  const visibleBatches = React.useMemo(() => getVisibleBatches(state, scope), [state, scope]);
  const facultyProfiles = React.useMemo(
    () => state.profiles.filter((p) => p.role === 'faculty'),
    [state.profiles],
  );

  const [title, setTitle] = React.useState('');
  const [startsAt, setStartsAt] = React.useState('2027-01-10T04:00:00.000Z');
  const [endsAt, setEndsAt] = React.useState('2027-06-30T14:30:00.000Z');
  const [priceInr, setPriceInr] = React.useState('24999');

  const handleCreateBatch = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!isAdmin) return;
    const inr = Number(priceInr);
    const pricePaise = Number.isFinite(inr) && inr >= 0 ? Math.round(inr * 100) : 0;
    updateState((prev) =>
      createBatch(prev, scope.actorId, {
        title,
        startsAt: startsAt.trim() || null,
        endsAt: endsAt.trim() || null,
        pricePaise,
      }),
    );
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.batches.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {isAdmin ? panelMessages.batches.subtitleAdmin : panelMessages.batches.subtitleFaculty}
        </p>
      </div>

      {isAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{panelMessages.batches.newBatchTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreateBatch}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={panelMessages.batches.batchTitlePlaceholder}
                aria-label={panelMessages.batches.batchTitleLabel}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm lg:col-span-2"
              />
              <input
                type="text"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
                aria-label={panelMessages.batches.startsAtLabel}
                className="h-10 rounded-md border border-input bg-background px-3 text-xs font-mono"
              />
              <input
                type="text"
                value={endsAt}
                onChange={(event) => setEndsAt(event.target.value)}
                aria-label={panelMessages.batches.endsAtLabel}
                className="h-10 rounded-md border border-input bg-background px-3 text-xs font-mono"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  value={priceInr}
                  onChange={(event) => setPriceInr(event.target.value)}
                  aria-label={panelMessages.batches.priceInrLabel}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
                <Button type="submit">
                  <PlusIcon className="h-4 w-4" />
                  <span>{panelMessages.batches.createBatchButton}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {visibleBatches.length === 0 ? (
        <EmptyState
          title={panelMessages.batches.emptyTitle}
          description={panelMessages.batches.emptyDescription}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleBatches.map((batch) => {
            const linkedCourseIds = state.batchCourses
              .filter((bc) => bc.batch_id === batch.id)
              .map((bc) => bc.course_id);
            const linkedCourses = state.courses.filter((c) => linkedCourseIds.includes(c.id));
            const unlinkedCourses = state.courses.filter((c) => !linkedCourseIds.includes(c.id));

            const assignedFacultyIds = state.facultyBatchAssignments
              .filter((fa) => fa.batch_id === batch.id)
              .map((fa) => fa.faculty_id);
            const assignedFaculty = facultyProfiles.filter((f) =>
              assignedFacultyIds.includes(f.id),
            );
            const unassignedFaculty = facultyProfiles.filter(
              (f) => !assignedFacultyIds.includes(f.id),
            );

            const enrolledCount = state.enrollments.filter(
              (e) => e.batch_id === batch.id && e.revoked_at === null,
            ).length;

            return (
              <Card key={batch.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle>{batch.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {formatUtcTimestamp(batch.starts_at)} → {formatUtcTimestamp(batch.ends_at)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={batch.published ? 'default' : 'secondary'}>
                      {batch.published
                        ? panelMessages.common.published
                        : panelMessages.common.draft}
                    </Badge>
                    {isAdmin ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateState((prev) => toggleBatchPublish(prev, batch.id))}
                      >
                        {panelMessages.batches.togglePublish}
                      </Button>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span>
                      Fee:{' '}
                      <strong className="text-foreground">
                        {formatPaiseToInr(batch.price_paise)}
                      </strong>
                    </span>
                    <span>
                      {panelMessages.batches.studentsEnrolledLabel}:{' '}
                      <strong className="text-foreground">{enrolledCount}</strong>
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {panelMessages.batches.linkedCoursesLabel}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {linkedCourses.map((course) => (
                        <div
                          key={course.id}
                          className="inline-flex items-center gap-1.5 rounded-md border bg-secondary/40 px-2.5 py-1 text-xs"
                        >
                          <span>{course.title}</span>
                          {isAdmin ? (
                            <button
                              type="button"
                              aria-label={`${panelMessages.batches.unassign} ${course.title}`}
                              onClick={() =>
                                updateState((prev) =>
                                  removeCourseFromBatch(prev, batch.id, course.id),
                                )
                              }
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    {isAdmin && unlinkedCourses.length > 0 ? (
                      <select
                        value=""
                        aria-label={panelMessages.batches.assignCourseLabel}
                        onChange={(event) => {
                          if (!event.target.value) return;
                          const courseId = event.target.value;
                          updateState((prev) => assignCourseToBatch(prev, batch.id, courseId));
                        }}
                        className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="">+ {panelMessages.batches.assignCourseLabel}</option>
                        {unlinkedCourses.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.title}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {panelMessages.batches.assignedFacultyLabel}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {assignedFaculty.map((fac) => (
                        <div
                          key={fac.id}
                          className="inline-flex items-center gap-1.5 rounded-md border bg-accent/20 px-2.5 py-1 text-xs"
                        >
                          <span>{fac.name}</span>
                          {isAdmin ? (
                            <button
                              type="button"
                              aria-label={`${panelMessages.batches.unassign} ${fac.name}`}
                              onClick={() =>
                                updateState((prev) =>
                                  removeFacultyFromBatch(prev, scope.actorId, batch.id, fac.id),
                                )
                              }
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    {isAdmin && unassignedFaculty.length > 0 ? (
                      <select
                        value=""
                        aria-label={panelMessages.batches.assignFacultyLabel}
                        onChange={(event) => {
                          if (!event.target.value) return;
                          const facultyId = event.target.value;
                          updateState((prev) =>
                            assignFacultyToBatch(prev, scope.actorId, batch.id, facultyId),
                          );
                        }}
                        className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="">+ {panelMessages.batches.assignFacultyLabel}</option>
                        {unassignedFaculty.map((fac) => (
                          <option key={fac.id} value={fac.id}>
                            {fac.name}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
