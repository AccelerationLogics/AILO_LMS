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
import type { AnnouncementsRow } from '../contracts';
import { PlusIcon, TrashIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  createAnnouncement,
  deleteAnnouncement,
  formatUtcTimestamp,
  publishAnnouncement,
} from '../panel-store';

export function AnnouncementsPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const [title, setTitle] = React.useState('');
  const [batchId, setBatchId] = React.useState<string>('');
  const [body, setBody] = React.useState('');
  const [publishNow, setPublishNow] = React.useState(true);
  const [pendingDelete, setPendingDelete] = React.useState<AnnouncementsRow | null>(null);

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    updateState((prev) =>
      createAnnouncement(prev, scope.actorId, {
        batchId: batchId || null,
        title,
        body,
        publishNow,
      }),
    );
    setTitle('');
    setBody('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.announcements.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.announcements.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.announcements.createTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.announcements.titleLabel}</span>
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={panelMessages.announcements.titlePlaceholder}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.announcements.targetLabel}</span>
                <select
                  value={batchId}
                  onChange={(event) => setBatchId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="">{panelMessages.announcements.instituteWideOption}</option>
                  {state.batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium">
              <span>{panelMessages.announcements.bodyLabel}</span>
              <textarea
                rows={3}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder={panelMessages.announcements.bodyPlaceholder}
                className="w-full rounded-md border border-input bg-background p-2.5 text-sm"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(event) => setPublishNow(event.target.checked)}
                />
                <span>{panelMessages.announcements.publishNowLabel}</span>
              </label>
              <Button type="submit">
                <PlusIcon className="h-4 w-4" />
                <span>{panelMessages.announcements.createButton}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {state.announcements.length === 0 ? (
        <EmptyState
          title={panelMessages.announcements.emptyTitle}
          description={panelMessages.announcements.emptyDescription}
        />
      ) : (
        <div className="space-y-3">
          {state.announcements.map((item) => {
            const batch = item.batch_id ? state.batches.find((b) => b.id === item.batch_id) : null;
            return (
              <Card key={item.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.published_at ? 'default' : 'secondary'}>
                        {item.published_at
                          ? panelMessages.common.published
                          : panelMessages.common.draft}
                      </Badge>
                      <Badge variant="outline">
                        {batch ? batch.title : panelMessages.announcements.instituteWideOption}
                      </Badge>
                    </div>
                    <CardTitle className="pt-2">{item.title}</CardTitle>
                    <CardDescription>{formatUtcTimestamp(item.created_at)}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {!item.published_at ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateState((prev) => publishAnnouncement(prev, item.id))}
                      >
                        {panelMessages.announcements.publishButton}
                      </Button>
                    ) : null}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={panelMessages.common.delete}
                      onClick={() => setPendingDelete(item)}
                    >
                      <TrashIcon className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground">{item.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmActionModal
        open={pendingDelete !== null}
        title={panelMessages.announcements.deleteConfirmTitle}
        description={panelMessages.announcements.deleteConfirmBody}
        targetSummary={pendingDelete?.title ?? ''}
        confirmLabel={panelMessages.common.delete}
        onConfirm={(reason) => {
          if (!pendingDelete) return;
          updateState((prev) =>
            deleteAnnouncement(prev, scope.actorId, pendingDelete.id, true, reason),
          );
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
