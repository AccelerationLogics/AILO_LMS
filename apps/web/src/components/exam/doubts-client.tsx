'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  cn,
} from '@ca/ui';
import type { DoubtReplyView, DoubtTopicView } from './contracts';
import { ChevronLeftIcon, MessageSquareIcon } from './icons';
import { examMessages } from './messages';
import { MOCK_CURRENT_STUDENT, MOCK_DOUBT_REPLIES, MOCK_DOUBT_TOPICS } from './mock-data';
import { SupportSectionTabs } from './section-tabs';
import { formatUtcDateTime } from './support-utils';

export function DoubtsClient(): React.JSX.Element {
  const [topics, setTopics] = React.useState<readonly DoubtTopicView[]>(MOCK_DOUBT_TOPICS);
  const [replies, setReplies] = React.useState<readonly DoubtReplyView[]>(MOCK_DOUBT_REPLIES);
  const [lessonFilter, setLessonFilter] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  // On wide viewports preselect first topic; on mobile show list first
  const [selectedTopicId, setSelectedTopicId] = React.useState<string | null>(
    MOCK_DOUBT_TOPICS[0]?.id ?? null,
  );
  const [mobileDetailOpen, setMobileDetailOpen] = React.useState<boolean>(false);
  const [newReplyBody, setNewReplyBody] = React.useState<string>('');
  const [editingReplyId, setEditingReplyId] = React.useState<string | null>(null);
  const [editingReplyText, setEditingReplyText] = React.useState<string>('');
  const [createModalOpen, setCreateModalOpen] = React.useState<boolean>(false);
  const [newTopicLesson, setNewTopicLesson] = React.useState<string>(
    MOCK_DOUBT_TOPICS[0]?.lesson_id ?? 'lesson-as19-01',
  );
  const [newTopicTitle, setNewTopicTitle] = React.useState<string>('');
  const [newTopicBody, setNewTopicBody] = React.useState<string>('');

  const lessonOptions = React.useMemo(() => {
    const map = new Map<string, { readonly id: string; readonly label: string }>();
    for (const topic of topics) {
      if (!map.has(topic.lesson_id)) {
        map.set(topic.lesson_id, {
          id: topic.lesson_id,
          label: `${topic.courseTitle} — ${topic.lessonTitle}`,
        });
      }
    }
    return Array.from(map.values());
  }, [topics]);

  const filteredTopics = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics.filter((topic) => {
      if (lessonFilter !== 'all' && topic.lesson_id !== lessonFilter) return false;
      if (
        q &&
        !topic.title.toLowerCase().includes(q) &&
        !topic.body.toLowerCase().includes(q) &&
        !topic.lessonTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [topics, lessonFilter, searchQuery]);

  const activeTopic =
    filteredTopics.find((t) => t.id === selectedTopicId) ?? filteredTopics[0] ?? null;

  const activeReplies = React.useMemo(() => {
    if (!activeTopic) return [];
    return replies.filter((r) => r.topic_id === activeTopic.id);
  }, [replies, activeTopic]);

  const handleSelectTopic = (topicId: string): void => {
    setSelectedTopicId(topicId);
    setMobileDetailOpen(true);
    setEditingReplyId(null);
  };

  const handlePostReply = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!activeTopic || !newReplyBody.trim()) return;

    const reply: DoubtReplyView = {
      id: `reply-${Date.now()}`,
      topic_id: activeTopic.id,
      author_id: MOCK_CURRENT_STUDENT.id,
      authorName: MOCK_CURRENT_STUDENT.name,
      authorRole: 'student',
      body: newReplyBody.trim(),
      created_at: new Date().toISOString(),
      isOwn: true,
    };

    setReplies((prev) => [...prev, reply]);
    setTopics((prev) =>
      prev.map((t) => (t.id === activeTopic.id ? { ...t, replyCount: t.replyCount + 1 } : t)),
    );
    setNewReplyBody('');
  };

  const handleSaveEditReply = (replyId: string): void => {
    if (!editingReplyText.trim()) return;
    setReplies((prev) =>
      prev.map((r) => (r.id === replyId ? { ...r, body: editingReplyText.trim() } : r)),
    );
    setEditingReplyId(null);
    setEditingReplyText('');
  };

  const handleDeleteReply = (replyId: string, topicId: string): void => {
    setReplies((prev) => prev.filter((r) => r.id !== replyId));
    setTopics((prev) =>
      prev.map((t) => (t.id === topicId ? { ...t, replyCount: Math.max(0, t.replyCount - 1) } : t)),
    );
  };

  const handleCreateTopic = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!newTopicTitle.trim() || !newTopicBody.trim()) return;

    const matchedTemplate = topics.find((t) => t.lesson_id === newTopicLesson);
    const created: DoubtTopicView = {
      id: `topic-${Date.now()}`,
      lesson_id: newTopicLesson,
      lessonTitle: matchedTemplate?.lessonTitle ?? 'Lesson Doubt',
      courseTitle: matchedTemplate?.courseTitle ?? 'CA Course',
      author_id: MOCK_CURRENT_STUDENT.id,
      authorName: MOCK_CURRENT_STUDENT.name,
      authorRole: 'student',
      title: newTopicTitle.trim(),
      body: newTopicBody.trim(),
      created_at: new Date().toISOString(),
      replyCount: 0,
      resolved: false,
    };

    setTopics((prev) => [created, ...prev]);
    setSelectedTopicId(created.id);
    setMobileDetailOpen(true);
    setCreateModalOpen(false);
    setNewTopicTitle('');
    setNewTopicBody('');
  };

  return (
    <div className="space-y-5">
      <SupportSectionTabs currentPath="/support/doubts" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="doubt-lesson-filter">
            {examMessages.support.doubts.lessonFilterLabel}
          </label>
          <select
            id="doubt-lesson-filter"
            value={lessonFilter}
            onChange={(e) => setLessonFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">{examMessages.support.doubts.allLessons}</option>
            {lessonOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={examMessages.support.doubts.searchPlaceholder}
            aria-label={examMessages.support.doubts.searchPlaceholder}
            className="h-9 w-56 rounded-md border border-input bg-background px-3 text-sm sm:w-64"
          />
        </div>

        <Button size="sm" onClick={() => setCreateModalOpen(true)}>
          {examMessages.support.doubts.newTopicButton}
        </Button>
      </div>

      {filteredTopics.length === 0 ? (
        <EmptyState
          title={examMessages.support.doubts.emptyTopicsTitle}
          description={examMessages.support.doubts.emptyTopicsDesc}
          action={
            <Button size="sm" onClick={() => setCreateModalOpen(true)}>
              {examMessages.support.doubts.newTopicButton}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* Master List (hidden on mobile when thread detail is open) */}
          <Card className={cn('overflow-hidden', mobileDetailOpen && 'hidden md:block')}>
            <ul className="divide-y">
              {filteredTopics.map((topic) => {
                const isSelected = activeTopic?.id === topic.id;
                return (
                  <li key={topic.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectTopic(topic.id)}
                      className={cn(
                        'flex w-full flex-col gap-1.5 p-4 text-left transition-colors hover:bg-secondary/50',
                        isSelected && 'bg-secondary/80',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-primary">
                          {topic.lessonTitle}
                        </span>
                        <Badge variant={topic.resolved ? 'default' : 'outline'}>
                          {topic.resolved
                            ? examMessages.support.doubts.resolvedBadge
                            : examMessages.support.doubts.openBadge}
                        </Badge>
                      </div>
                      <span className="line-clamp-2 font-semibold text-foreground">
                        {topic.title}
                      </span>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{topic.authorName}</span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquareIcon className="h-3.5 w-3.5" />
                          {examMessages.support.doubts.repliesCount(topic.replyCount)}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Detail Thread View */}
          <Card className={cn(!mobileDetailOpen && 'hidden md:block')}>
            {activeTopic ? (
              <>
                <CardHeader className="border-b">
                  <div className="mb-2 md:hidden">
                    <Button variant="outline" size="sm" onClick={() => setMobileDetailOpen(false)}>
                      <ChevronLeftIcon className="h-4 w-4" />
                      <span>{examMessages.support.doubts.backToTopics}</span>
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">{activeTopic.lessonTitle}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatUtcDateTime(activeTopic.created_at)}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-lg">{activeTopic.title}</CardTitle>
                  <CardDescription className="text-foreground/90">
                    {activeTopic.body}
                  </CardDescription>
                  <p className="text-xs text-muted-foreground">Asked by {activeTopic.authorName}</p>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                  <ul className="space-y-3">
                    {activeReplies.map((reply) => (
                      <li
                        key={reply.id}
                        className={cn(
                          'rounded-lg border p-3.5 text-sm',
                          reply.authorRole === 'faculty' && 'border-primary/40 bg-primary/5',
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{reply.authorName}</span>
                            {reply.authorRole === 'faculty' ? (
                              <Badge variant="default">Faculty</Badge>
                            ) : null}
                            <span className="text-xs text-muted-foreground">
                              {formatUtcDateTime(reply.created_at)}
                            </span>
                          </div>

                          {reply.isOwn && editingReplyId !== reply.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReplyId(reply.id);
                                  setEditingReplyText(reply.body);
                                }}
                                className="text-xs font-medium text-primary underline"
                              >
                                {examMessages.support.doubts.editReply}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteReply(reply.id, activeTopic.id)}
                                className="text-xs font-medium text-destructive underline"
                              >
                                {examMessages.support.doubts.deleteReply}
                              </button>
                            </div>
                          ) : null}
                        </div>

                        {editingReplyId === reply.id ? (
                          <div className="mt-2 space-y-2">
                            <textarea
                              value={editingReplyText}
                              onChange={(e) => setEditingReplyText(e.target.value)}
                              rows={3}
                              className="w-full rounded-md border border-input bg-background p-2 text-sm"
                            />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleSaveEditReply(reply.id)}>
                                {examMessages.support.doubts.saveEdit}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingReplyId(null)}
                              >
                                {examMessages.support.doubts.cancelEdit}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2 leading-relaxed">{reply.body}</p>
                        )}
                      </li>
                    ))}
                  </ul>

                  <form onSubmit={handlePostReply} className="space-y-2 border-t pt-4">
                    <textarea
                      value={newReplyBody}
                      onChange={(e) => setNewReplyBody(e.target.value)}
                      placeholder={examMessages.support.doubts.replyPlaceholder}
                      aria-label={examMessages.support.doubts.replyPlaceholder}
                      rows={3}
                      className="w-full rounded-md border border-input bg-background p-3 text-sm"
                    />
                    <div className="flex justify-end">
                      <Button type="submit" size="sm" disabled={!newReplyBody.trim()}>
                        {examMessages.support.doubts.postReply}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </>
            ) : (
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                {examMessages.support.doubts.selectTopicHint}
              </CardContent>
            )}
          </Card>
        </div>
      )}

      {/* Ask a Doubt Modal */}
      {createModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-doubt-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm"
        >
          <Card className="w-full max-w-lg shadow-xl">
            <form onSubmit={handleCreateTopic}>
              <CardHeader>
                <CardTitle id="ask-doubt-title">{examMessages.support.doubts.modalTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="space-y-1">
                  <label htmlFor="new-doubt-lesson" className="font-medium">
                    {examMessages.support.doubts.modalLessonLabel}
                  </label>
                  <select
                    id="new-doubt-lesson"
                    value={newTopicLesson}
                    onChange={(e) => setNewTopicLesson(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3"
                  >
                    {lessonOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="new-doubt-title" className="font-medium">
                    {examMessages.support.doubts.modalTitleLabel}
                  </label>
                  <input
                    id="new-doubt-title"
                    type="text"
                    required
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    placeholder={examMessages.support.doubts.modalTitlePlaceholder}
                    className="h-9 w-full rounded-md border border-input bg-background px-3"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="new-doubt-body" className="font-medium">
                    {examMessages.support.doubts.modalBodyLabel}
                  </label>
                  <textarea
                    id="new-doubt-body"
                    required
                    rows={4}
                    value={newTopicBody}
                    onChange={(e) => setNewTopicBody(e.target.value)}
                    placeholder={examMessages.support.doubts.modalBodyPlaceholder}
                    className="w-full rounded-md border border-input bg-background p-3"
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setCreateModalOpen(false)}
                >
                  {examMessages.common.cancel}
                </Button>
                <Button type="submit" size="sm">
                  {examMessages.support.doubts.createTopicButton}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
