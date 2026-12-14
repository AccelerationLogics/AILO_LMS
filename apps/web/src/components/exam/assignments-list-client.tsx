'use client';

import Link from 'next/link';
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
} from '@ca/ui';
import type { AssignmentView } from './contracts';
import { CheckCircleIcon, FileTextIcon, UploadIcon } from './icons';
import { examMessages } from './messages';
import { listAssignments } from './mock-data';
import { ExamSectionTabs } from './section-tabs';
import { formatUtcDateTime } from './support-utils';

export function AssignmentsListClient(): React.JSX.Element {
  const [assignments] = React.useState<readonly AssignmentView[]>(() => listAssignments());

  return (
    <div className="space-y-6">
      <ExamSectionTabs currentPath="/assignments" />

      <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
              {examMessages.assignments.heading}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {examMessages.assignments.subheading}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/exams">{examMessages.subnav.exams}</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {assignments.map((item) => {
          const status = item.submission?.status ?? 'not_submitted';
          const statusBadgeVariant =
            status === 'evaluated' ? 'default' : status === 'submitted' ? 'secondary' : 'outline';
          const statusLabel =
            status === 'evaluated'
              ? examMessages.assignments.statusEvaluated
              : status === 'submitted'
                ? examMessages.assignments.statusSubmitted
                : examMessages.assignments.statusNotSubmitted;

          return (
            <Card key={item.assignment.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary">{item.courseTitle}</Badge>
                  <Badge variant={statusBadgeVariant}>{statusLabel}</Badge>
                </div>
                <CardTitle className="text-base sm:text-lg">{item.assignment.title}</CardTitle>
                {item.assignment.instructions ? (
                  <CardDescription className="line-clamp-2">
                    {item.assignment.instructions}
                  </CardDescription>
                ) : null}
              </CardHeader>

              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <FileTextIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Max marks: {item.maxMarks}
                    {item.assignment.ends_at
                      ? ` · Due ${formatUtcDateTime(item.assignment.ends_at)}`
                      : ''}
                  </span>
                </div>
                {item.evaluation ? (
                  <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs font-medium text-foreground">
                    <CheckCircleIcon className="h-4 w-4 shrink-0 text-primary" />
                    <span>
                      {examMessages.assignments.detail.marksAwarded(
                        item.evaluation.marks,
                        item.maxMarks,
                      )}
                    </span>
                  </div>
                ) : item.submissionFileName ? (
                  <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-foreground">
                    <UploadIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{item.submissionFileName}</span>
                  </div>
                ) : null}
              </CardContent>

              <CardFooter>
                <Button asChild size="sm" variant={item.evaluation ? 'default' : 'outline'}>
                  <Link href={`/assignments/${item.assignment.id}`}>
                    {item.evaluation
                      ? examMessages.assignments.viewFeedback
                      : examMessages.assignments.openAssignment}
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
