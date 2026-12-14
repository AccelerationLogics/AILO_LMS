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
import type { LiveClassesRow } from '../contracts';
import { PlusIcon, TrashIcon, VideoIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  attachRecordingLesson,
  createLiveClass,
  deleteLiveClass,
  formatUtcTimestamp,
  getVisibleBatches,
  getVisibleLiveClasses,
} from '../panel-store';

export function LiveClassesPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const visibleBatches = React.useMemo(() => getVisibleBatches(state, scope), [state, scope]);
  const visibleClasses = React.useMemo(() => getVisibleLiveClasses(state, scope), [state, scope]);

  const [title, setTitle] = React.useState('');
  const [batchId, setBatchId] = React.useState(() => visibleBatches[0]?.id ?? '');
  const [startsAt, setStartsAt] = React.useState('2026-12-22T04:30:00.000Z');
  const [endsAt, setEndsAt] = React.useState('2026-12-22T06:30:00.000Z');
  const [meetUrl, setMeetUrl] = React.useState('https://meet.google.com/ca-live-session');
  const [recordingLessonId, setRecordingLessonId] = React.useState('');
  const [pendingDelete, setPendingDelete] = React.useState<LiveClassesRow | null>(null);

  React.useEffect(() => {
    if (!visibleBatches.some((b) => b.id === batchId)) {
      setBatchId(visibleBatches[0]?.id ?? '');
    }
  }, [visibleBatches, batchId]);

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!batchId) return;
    updateState((prev) =>
      createLiveClass(prev, scope, {
        batchId,
        title,
        startsAt,
        endsAt,
        meetUrl,
        recordingLessonId: recordingLessonId || null,
      }),
    );
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.liveClasses.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {scope.role === 'admin'
            ? panelMessages.liveClasses.subtitleAdmin
            : panelMessages.liveClasses.subtitleFaculty}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.liveClasses.createTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.liveClasses.classTitleLabel}</span>
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={panelMessages.liveClasses.classTitlePlaceholder}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.liveClasses.batchLabel}</span>
                <select
                  value={batchId}
                  onChange={(event) => setBatchId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {visibleBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.liveClasses.meetUrlLabel}</span>
                <input
                  type="url"
                  value={meetUrl}
                  onChange={(event) => setMeetUrl(event.target.value)}
                  placeholder={panelMessages.liveClasses.meetUrlPlaceholder}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.liveClasses.startsAtLabel}</span>
                <input
                  type="text"
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-mono"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.liveClasses.endsAtLabel}</span>
                <input
                  type="text"
                  value={endsAt}
                  onChange={(event) => setEndsAt(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-mono"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.liveClasses.recordingLessonLabel}</span>
                <select
                  value={recordingLessonId}
                  onChange={(event) => setRecordingLessonId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="">{panelMessages.liveClasses.noRecordingOption}</option>
                  {state.lessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <Button type="submit">
              <PlusIcon className="h-4 w-4" />
              <span>{panelMessages.liveClasses.createButton}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {visibleClasses.length === 0 ? (
        <EmptyState
          title={panelMessages.liveClasses.emptyTitle}
          description={panelMessages.liveClasses.emptyDescription}
        />
      ) : (
        <div className="space-y-3">
          {visibleClasses.map((lc) => {
            const batch = state.batches.find((b) => b.id === lc.batch_id);
            const recordingLesson = lc.recording_lesson_id
              ? state.lessons.find((l) => l.id === lc.recording_lesson_id)
              : null;

            return (
              <Card key={lc.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{batch?.title ?? lc.batch_id}</Badge>
                      <Badge variant={recordingLesson ? 'default' : 'secondary'}>
                        {recordingLesson ? 'Recording Linked' : 'No Recording'}
                      </Badge>
                    </div>
                    <CardTitle className="pt-2">{lc.title}</CardTitle>
                    <CardDescription>
                      {formatUtcTimestamp(lc.starts_at)} → {formatUtcTimestamp(lc.ends_at)}
                    </CardDescription>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={panelMessages.common.delete}
                    onClick={() => setPendingDelete(lc)}
                  >
                    <TrashIcon className="h-4 w-4 text-destructive" />
                  </Button>
                </CardHeader>

                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-xs font-mono text-primary">
                    <VideoIcon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{lc.meet_url}</span>
                  </div>

                  <label className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">
                      {panelMessages.liveClasses.attachRecordingLabel}:
                    </span>
                    <select
                      value={lc.recording_lesson_id ?? ''}
                      onChange={(event) => {
                        const nextId = event.target.value || null;
                        updateState((prev) => attachRecordingLesson(prev, scope, lc.id, nextId));
                      }}
                      className="h-9 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="">{panelMessages.liveClasses.noRecordingOption}</option>
                      {state.lessons.map((lesson) => (
                        <option key={lesson.id} value={lesson.id}>
                          {lesson.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmActionModal
        open={pendingDelete !== null}
        title={panelMessages.liveClasses.deleteConfirmTitle}
        description={panelMessages.liveClasses.deleteConfirmBody}
        targetSummary={pendingDelete?.title ?? ''}
        confirmLabel={panelMessages.common.delete}
        onConfirm={(reason) => {
          if (!pendingDelete) return;
          updateState((prev) => deleteLiveClass(prev, scope, pendingDelete.id, true, reason));
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
