'use client';

import * as React from 'react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@ca/ui';
import { ConfirmActionModal } from '../confirm-modal';
import type { StudentFilterStatus, StudentListItem } from '../contracts';
import { SearchIcon } from '../icons';
import { panelMessages } from '../messages';
import { PaginationControls } from '../pagination-controls';
import { usePanelStore } from '../panel-context';
import {
  blockStudent,
  createManualEnrollment,
  extendStudentValidity,
  formatUtcTimestamp,
  queryStudentsPage,
  resetStudentDevices,
  revokeEnrollment,
  unblockStudent,
} from '../panel-store';

type StudentPendingAction =
  | { readonly kind: 'block'; readonly student: StudentListItem }
  | { readonly kind: 'unblock'; readonly student: StudentListItem }
  | { readonly kind: 'reset_devices'; readonly student: StudentListItem }
  | { readonly kind: 'extend_validity'; readonly student: StudentListItem }
  | {
      readonly kind: 'revoke_enrollment';
      readonly student: StudentListItem;
      readonly enrollmentId: string;
    }
  | {
      readonly kind: 'manual_enrol';
      readonly studentId: string;
      readonly studentName: string;
      readonly targetType: 'course' | 'batch';
      readonly targetId: string;
      readonly targetTitle: string;
      readonly validityDays: number | null;
      readonly viewLimitPerLesson: number | null;
    };

export function StudentsPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();

  const [rawSearch, setRawSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<StudentFilterStatus>('all');
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(rawSearch);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [rawSearch]);

  const studentProfiles = React.useMemo(
    () => state.profiles.filter((p) => p.role === 'student'),
    [state.profiles],
  );

  const pageResult = React.useMemo(
    () =>
      queryStudentsPage(state, {
        page,
        pageSize,
        search: debouncedSearch,
        status: statusFilter,
      }),
    [state, page, pageSize, debouncedSearch, statusFilter],
  );

  // Manual enrolment form state
  const [manualStudentId, setManualStudentId] = React.useState(() => studentProfiles[0]?.id ?? '');
  const [manualTargetType, setManualTargetType] = React.useState<'course' | 'batch'>('course');
  const [manualCourseId, setManualCourseId] = React.useState(() => state.courses[0]?.id ?? '');
  const [manualBatchId, setManualBatchId] = React.useState(() => state.batches[0]?.id ?? '');
  const [manualValidityDays, setManualValidityDays] = React.useState('180');
  const [manualViewLimit, setManualViewLimit] = React.useState('3');

  const [pendingAction, setPendingAction] = React.useState<StudentPendingAction | null>(null);

  const handleOpenManualConfirm = (event: React.FormEvent): void => {
    event.preventDefault();
    const student = studentProfiles.find((s) => s.id === manualStudentId);
    if (!student) return;
    const targetId = manualTargetType === 'course' ? manualCourseId : manualBatchId;
    const targetTitle =
      manualTargetType === 'course'
        ? (state.courses.find((c) => c.id === manualCourseId)?.title ?? manualCourseId)
        : (state.batches.find((b) => b.id === manualBatchId)?.title ?? manualBatchId);
    const valDays = Number(manualValidityDays);
    const viewLimit = Number(manualViewLimit);
    setPendingAction({
      kind: 'manual_enrol',
      studentId: student.id,
      studentName: student.name,
      targetType: manualTargetType,
      targetId,
      targetTitle,
      validityDays:
        manualValidityDays.trim() && Number.isFinite(valDays) && valDays > 0
          ? Math.trunc(valDays)
          : null,
      viewLimitPerLesson:
        manualViewLimit.trim() && Number.isFinite(viewLimit) && viewLimit > 0
          ? Math.trunc(viewLimit)
          : null,
    });
  };

  const handleConfirmAction = (reason: string): void => {
    if (!pendingAction) return;
    switch (pendingAction.kind) {
      case 'block':
        updateState((prev) =>
          blockStudent(prev, scope.actorId, pendingAction.student.profile.id, true, reason),
        );
        break;
      case 'unblock':
        updateState((prev) =>
          unblockStudent(prev, scope.actorId, pendingAction.student.profile.id, true, reason),
        );
        break;
      case 'reset_devices':
        updateState((prev) =>
          resetStudentDevices(prev, scope.actorId, pendingAction.student.profile.id, true, reason),
        );
        break;
      case 'extend_validity':
        updateState((prev) =>
          extendStudentValidity(
            prev,
            scope.actorId,
            pendingAction.student.profile.id,
            30,
            true,
            reason,
          ),
        );
        break;
      case 'revoke_enrollment':
        updateState((prev) =>
          revokeEnrollment(prev, scope.actorId, pendingAction.enrollmentId, true, reason),
        );
        break;
      case 'manual_enrol':
        updateState((prev) =>
          createManualEnrollment(
            prev,
            scope.actorId,
            {
              studentId: pendingAction.studentId,
              courseId: pendingAction.targetType === 'course' ? pendingAction.targetId : undefined,
              batchId: pendingAction.targetType === 'batch' ? pendingAction.targetId : undefined,
              validityDays: pendingAction.validityDays,
              viewLimitPerLesson: pendingAction.viewLimitPerLesson,
            },
            true,
            reason,
          ),
        );
        break;
    }
    setPendingAction(null);
  };

  const modalCopy = React.useMemo(() => {
    if (!pendingAction) {
      return {
        title: '',
        description: '',
        targetSummary: '',
        variant: 'destructive' as const,
      };
    }
    switch (pendingAction.kind) {
      case 'block':
        return {
          title: panelMessages.students.confirmBlockTitle,
          description: panelMessages.students.confirmBlockBody,
          targetSummary: `${pendingAction.student.profile.name} (${pendingAction.student.profile.phone ?? 'No phone'})`,
          variant: 'destructive' as const,
        };
      case 'unblock':
        return {
          title: panelMessages.students.confirmUnblockTitle,
          description: panelMessages.students.confirmUnblockBody,
          targetSummary: pendingAction.student.profile.name,
          variant: 'default' as const,
        };
      case 'reset_devices':
        return {
          title: panelMessages.students.confirmResetDevicesTitle,
          description: panelMessages.students.confirmResetDevicesBody,
          targetSummary: `${pendingAction.student.profile.name} · ${pendingAction.student.activeDeviceCount} active device(s)`,
          variant: 'destructive' as const,
        };
      case 'extend_validity':
        return {
          title: panelMessages.students.confirmExtendTitle,
          description: panelMessages.students.confirmExtendBody,
          targetSummary: `${pendingAction.student.profile.name} (+30 days)`,
          variant: 'default' as const,
        };
      case 'revoke_enrollment':
        return {
          title: panelMessages.students.confirmRevokeTitle,
          description: panelMessages.students.confirmRevokeBody,
          targetSummary: `${pendingAction.student.profile.name} · ${pendingAction.enrollmentId}`,
          variant: 'destructive' as const,
        };
      case 'manual_enrol':
        return {
          title: panelMessages.students.confirmManualEnrolTitle,
          description: panelMessages.students.confirmManualEnrolBody,
          targetSummary: `${pendingAction.studentName} → ${pendingAction.targetTitle}`,
          variant: 'default' as const,
        };
    }
  }, [pendingAction]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.students.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.students.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.students.manualEnrolTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleOpenManualConfirm}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
          >
            <label className="space-y-1 text-xs font-medium">
              <span>{panelMessages.students.selectStudentLabel}</span>
              <select
                value={manualStudentId}
                onChange={(event) => setManualStudentId(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                {studentProfiles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phone ?? s.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium">
              <span>{panelMessages.students.targetTypeLabel}</span>
              <select
                value={manualTargetType}
                onChange={(event) => setManualTargetType(event.target.value as 'course' | 'batch')}
                className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="course">{panelMessages.students.courseTarget}</option>
                <option value="batch">{panelMessages.students.batchTarget}</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium lg:col-span-2">
              <span>
                {manualTargetType === 'course'
                  ? panelMessages.students.courseTarget
                  : panelMessages.students.batchTarget}
              </span>
              {manualTargetType === 'course' ? (
                <select
                  value={manualCourseId}
                  onChange={(event) => setManualCourseId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={manualBatchId}
                  onChange={(event) => setManualBatchId(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {state.batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              )}
            </label>

            <label className="space-y-1 text-xs font-medium">
              <span>{panelMessages.students.validityDaysLabel}</span>
              <input
                type="number"
                min={1}
                value={manualValidityDays}
                onChange={(event) => setManualValidityDays(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </label>

            <div className="flex items-end gap-2">
              <label className="w-24 space-y-1 text-xs font-medium">
                <span>{panelMessages.students.viewLimitLabel}</span>
                <input
                  type="number"
                  min={1}
                  value={manualViewLimit}
                  onChange={(event) => setManualViewLimit(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                />
              </label>
              <Button type="submit" className="flex-1">
                {panelMessages.students.grantEnrolmentButton}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={rawSearch}
                onChange={(event) => setRawSearch(event.target.value)}
                placeholder={panelMessages.students.searchPlaceholder}
                aria-label={panelMessages.students.searchPlaceholder}
                className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span>{panelMessages.students.statusFilterLabel}</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StudentFilterStatus);
                  setPage(1);
                }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="all">{panelMessages.common.allOption}</option>
                <option value="active">{panelMessages.common.active}</option>
                <option value="blocked">{panelMessages.common.blocked}</option>
                <option value="expired">{panelMessages.common.expired}</option>
              </select>
            </label>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {pageResult.items.length === 0 ? (
            <EmptyState
              compact
              title={panelMessages.students.emptyTitle}
              description={panelMessages.students.emptyDescription}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 pr-3">{panelMessages.students.tableHeaders.student}</th>
                    <th className="py-2.5 pr-3">{panelMessages.students.tableHeaders.contact}</th>
                    <th className="py-2.5 pr-3">
                      {panelMessages.students.tableHeaders.enrolments}
                    </th>
                    <th className="py-2.5 pr-3">{panelMessages.students.tableHeaders.devices}</th>
                    <th className="py-2.5 pr-3">{panelMessages.students.tableHeaders.validity}</th>
                    <th className="py-2.5 pr-3">{panelMessages.students.tableHeaders.status}</th>
                    <th className="py-2.5 text-right">
                      {panelMessages.students.tableHeaders.actions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageResult.items.map((item) => {
                    const latestActiveEnrollment = item.enrollments.find(
                      (e) => e.revoked_at === null,
                    );
                    const statusBadge = item.accountState.isBlocked
                      ? { variant: 'destructive' as const, label: panelMessages.common.blocked }
                      : item.activeEnrollmentCount > 0
                        ? { variant: 'default' as const, label: panelMessages.common.active }
                        : { variant: 'secondary' as const, label: panelMessages.common.expired };

                    return (
                      <tr key={item.profile.id} className="align-top">
                        <td className="py-3 pr-3 font-medium text-foreground">
                          <div>{item.profile.name}</div>
                          <div className="text-xs font-normal text-muted-foreground">
                            {item.profile.id.slice(0, 13)}…
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-xs text-muted-foreground">
                          <div className="text-foreground">{item.profile.phone ?? '—'}</div>
                          <div>{item.profile.email ?? '—'}</div>
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          <span className="font-semibold text-foreground">
                            {item.activeEnrollmentCount}
                          </span>{' '}
                          / {item.enrollments.length}
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          <Badge variant="outline">{item.activeDeviceCount} / 2</Badge>
                        </td>
                        <td className="py-3 pr-3 text-xs text-muted-foreground">
                          {formatUtcTimestamp(item.latestValidUntil)}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setPendingAction({ kind: 'extend_validity', student: item })
                              }
                            >
                              {panelMessages.students.actions.extendValidity}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setPendingAction({ kind: 'reset_devices', student: item })
                              }
                            >
                              {panelMessages.students.actions.resetDevices}
                            </Button>
                            {latestActiveEnrollment ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setPendingAction({
                                    kind: 'revoke_enrollment',
                                    student: item,
                                    enrollmentId: latestActiveEnrollment.id,
                                  })
                                }
                              >
                                {panelMessages.students.actions.revokeEnrolment}
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant={item.accountState.isBlocked ? 'secondary' : 'destructive'}
                              onClick={() =>
                                setPendingAction({
                                  kind: item.accountState.isBlocked ? 'unblock' : 'block',
                                  student: item,
                                })
                              }
                            >
                              {item.accountState.isBlocked
                                ? panelMessages.students.actions.unblockStudent
                                : panelMessages.students.actions.blockStudent}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <PaginationControls
            page={pageResult.page}
            totalPages={pageResult.totalPages}
            totalCount={pageResult.totalCount}
            pageSize={pageResult.pageSize}
            hasPreviousPage={pageResult.hasPreviousPage}
            hasNextPage={pageResult.hasNextPage}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      <ConfirmActionModal
        open={pendingAction !== null}
        title={modalCopy.title}
        description={modalCopy.description}
        targetSummary={modalCopy.targetSummary}
        variant={modalCopy.variant}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
