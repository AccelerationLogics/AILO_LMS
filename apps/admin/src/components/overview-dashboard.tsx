'use client';

import * as React from 'react';
import Link from 'next/link';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ca/ui';
import type { AdminRoutePath } from './contracts';
import { panelMessages } from './messages';
import { usePanelStore } from './panel-context';
import {
  formatPaiseToInr,
  formatUtcTimestamp,
  getVisibleBatches,
  getVisibleLiveClasses,
  getVisibleSubmissions,
  getVisibleTopics,
  isRouteAllowedForRole,
} from './panel-store';

interface QuickModuleCard {
  readonly href: AdminRoutePath;
  readonly title: string;
  readonly description: string;
}

const ALL_MODULE_CARDS: readonly QuickModuleCard[] = [
  { href: '/courses', title: 'Courses', description: panelMessages.overview.cards.courses },
  { href: '/batches', title: 'Batches', description: panelMessages.overview.cards.batches },
  { href: '/students', title: 'Students', description: panelMessages.overview.cards.students },
  { href: '/exams', title: 'Mock Tests', description: panelMessages.overview.cards.exams },
  {
    href: '/evaluations',
    title: 'Evaluations',
    description: panelMessages.overview.cards.evaluations,
  },
  { href: '/doubts', title: 'Doubts', description: panelMessages.overview.cards.doubts },
  {
    href: '/announcements',
    title: 'Announcements',
    description: panelMessages.overview.cards.announcements,
  },
  {
    href: '/live-classes',
    title: 'Live Classes',
    description: panelMessages.overview.cards.liveClasses,
  },
  { href: '/coupons', title: 'Coupons', description: panelMessages.overview.cards.coupons },
  { href: '/reports', title: 'Reports', description: panelMessages.overview.cards.reports },
  { href: '/referrals', title: 'Referrals', description: panelMessages.overview.cards.referrals },
  { href: '/audit-log', title: 'Audit Log', description: panelMessages.overview.cards.auditLog },
];

export function OverviewDashboard(): React.JSX.Element {
  const { state, scope } = usePanelStore();

  const visibleBatches = React.useMemo(() => getVisibleBatches(state, scope), [state, scope]);
  const visibleSubmissions = React.useMemo(
    () => getVisibleSubmissions(state, scope),
    [state, scope],
  );
  const visibleTopics = React.useMemo(() => getVisibleTopics(state, scope), [state, scope]);
  const visibleLiveClasses = React.useMemo(
    () => getVisibleLiveClasses(state, scope),
    [state, scope],
  );

  const pendingEvaluations = visibleSubmissions.filter((s) => s.status === 'submitted').length;
  const replyTopicIds = new Set(state.discussionReplies.map((r) => r.topic_id));
  const openDoubts = visibleTopics.filter((t) => !replyTopicIds.has(t.id)).length;

  const activeStudentsCount = React.useMemo(
    () =>
      state.profiles.filter(
        (p) => p.role === 'student' && !state.studentAccountStates[p.id]?.isBlocked,
      ).length,
    [state.profiles, state.studentAccountStates],
  );
  const publishedCoursesCount = state.courses.filter((c) => c.published).length;
  const grossPaidPaise = state.orders
    .filter((o) => o.status === 'paid')
    .reduce((acc, o) => acc + o.amount_paise, 0);

  const quickModules = ALL_MODULE_CARDS.filter((card) =>
    isRouteAllowedForRole(card.href, scope.role),
  );

  const kpis =
    scope.role === 'admin'
      ? [
          {
            label: panelMessages.overview.metrics.activeStudents,
            value: String(activeStudentsCount),
          },
          {
            label: panelMessages.overview.metrics.publishedCourses,
            value: `${publishedCoursesCount}/${state.courses.length}`,
          },
          {
            label: panelMessages.overview.metrics.pendingEvaluations,
            value: String(pendingEvaluations),
          },
          { label: panelMessages.overview.metrics.openDoubts, value: String(openDoubts) },
          {
            label: panelMessages.overview.metrics.upcomingLiveClasses,
            value: String(visibleLiveClasses.length),
          },
          {
            label: panelMessages.overview.metrics.monthlyRevenue,
            value: formatPaiseToInr(grossPaidPaise),
          },
        ]
      : [
          {
            label: panelMessages.overview.facultyBatchSummaryTitle,
            value: String(visibleBatches.length),
          },
          {
            label: panelMessages.overview.metrics.pendingEvaluations,
            value: String(pendingEvaluations),
          },
          { label: panelMessages.overview.metrics.openDoubts, value: String(openDoubts) },
          {
            label: panelMessages.overview.metrics.upcomingLiveClasses,
            value: String(visibleLiveClasses.length),
          },
        ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.overview.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {scope.role === 'admin'
            ? panelMessages.overview.subtitleAdmin
            : panelMessages.overview.subtitleFaculty}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="pb-2">
              <CardDescription>{kpi.label}</CardDescription>
              <CardTitle className="text-2xl">{kpi.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      {scope.role === 'faculty' ? (
        <Card>
          <CardHeader>
            <CardTitle>{panelMessages.overview.facultyBatchSummaryTitle}</CardTitle>
            <CardDescription>
              {panelMessages.overview.facultyBatchSummaryDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {visibleBatches.map((batch) => (
              <div
                key={batch.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"
              >
                <div>
                  <div className="font-medium">{batch.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatUtcTimestamp(batch.starts_at)} — {formatUtcTimestamp(batch.ends_at)}
                  </div>
                </div>
                <Badge variant={batch.published ? 'default' : 'secondary'}>
                  {batch.published ? panelMessages.common.published : panelMessages.common.draft}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{panelMessages.overview.quickLinksTitle}</CardTitle>
          <CardDescription>{panelMessages.overview.quickLinksDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickModules.map((mod) => (
              <Link
                key={mod.href}
                href={mod.href}
                className="flex flex-col justify-between rounded-md border p-4 transition-colors hover:bg-secondary/50"
              >
                <div>
                  <div className="font-medium text-foreground">{mod.title}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{mod.description}</p>
                </div>
                <span className="mt-3 text-xs font-medium text-primary">{mod.href}</span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {scope.role === 'admin' ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>{panelMessages.overview.recentAuditTitle}</CardTitle>
              <CardDescription>{panelMessages.overview.recentAuditDescription}</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/audit-log">{panelMessages.overview.viewAllAudit}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {state.auditLogs.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{entry.action}</Badge>
                    <span className="font-medium text-foreground">{entry.target_table}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {formatUtcTimestamp(entry.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
