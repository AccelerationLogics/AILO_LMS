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
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import { formatUtcTimestamp, getVisibleTopics, replyToDoubtTopic } from '../panel-store';

export function DoubtsPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const visibleTopics = React.useMemo(() => getVisibleTopics(state, scope), [state, scope]);

  const [filter, setFilter] = React.useState<'all' | 'unanswered' | 'answered'>('all');
  const [replyDrafts, setReplyDrafts] = React.useState<Readonly<Record<string, string>>>({});

  const filteredTopics = React.useMemo(() => {
    return visibleTopics.filter((topic) => {
      const hasReply = state.discussionReplies.some((r) => r.topic_id === topic.id);
      if (filter === 'unanswered') return !hasReply;
      if (filter === 'answered') return hasReply;
      return true;
    });
  }, [visibleTopics, state.discussionReplies, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {panelMessages.doubts.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {scope.role === 'admin'
              ? panelMessages.doubts.subtitleAdmin
              : panelMessages.doubts.subtitleFaculty}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'unanswered', 'answered'] as const).map((key) => (
            <Button
              key={key}
              size="sm"
              variant={filter === key ? 'default' : 'outline'}
              onClick={() => setFilter(key)}
            >
              {key === 'all'
                ? panelMessages.doubts.filterAll
                : key === 'unanswered'
                  ? panelMessages.doubts.filterUnanswered
                  : panelMessages.doubts.filterAnswered}
            </Button>
          ))}
        </div>
      </div>

      {filteredTopics.length === 0 ? (
        <EmptyState
          title={panelMessages.doubts.emptyTitle}
          description={panelMessages.doubts.emptyDescription}
        />
      ) : (
        <div className="space-y-4">
          {filteredTopics.map((topic) => {
            const lesson = state.lessons.find((l) => l.id === topic.lesson_id);
            const chapter = state.chapters.find((c) => c.id === lesson?.chapter_id);
            const course = state.courses.find((c) => c.id === chapter?.course_id);
            const author = state.profiles.find((p) => p.id === topic.author_id);
            const replies = state.discussionReplies.filter((r) => r.topic_id === topic.id);
            const draft = replyDrafts[topic.id] ?? '';

            return (
              <Card key={topic.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardDescription>
                      {course?.title} · {lesson?.title}
                    </CardDescription>
                    <Badge variant={replies.length > 0 ? 'default' : 'accent'}>
                      {replies.length > 0
                        ? panelMessages.doubts.answeredBadge
                        : panelMessages.doubts.unansweredBadge}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">{topic.title}</CardTitle>
                  <CardDescription>
                    {author?.name ?? topic.author_id} · {formatUtcTimestamp(topic.created_at)}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-sm text-foreground">{topic.body}</p>

                  {replies.length > 0 ? (
                    <div className="space-y-2 border-l-2 border-primary/30 pl-4">
                      {replies.map((reply) => {
                        const replyAuthor = state.profiles.find((p) => p.id === reply.author_id);
                        return (
                          <div key={reply.id} className="rounded-md bg-secondary/40 p-3 text-sm">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {replyAuthor?.name ?? reply.author_id}
                              </span>
                              <span>{formatUtcTimestamp(reply.created_at)}</span>
                            </div>
                            <p className="mt-1">{reply.body}</p>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={draft}
                      onChange={(event) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [topic.id]: event.target.value,
                        }))
                      }
                      placeholder={panelMessages.doubts.replyPlaceholder}
                      className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        updateState((prev) => replyToDoubtTopic(prev, scope, topic.id, draft));
                        setReplyDrafts((prev) => ({ ...prev, [topic.id]: '' }));
                      }}
                    >
                      {panelMessages.doubts.postReply}
                    </Button>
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
