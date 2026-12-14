'use client';

import * as React from 'react';
import { Badge, Card, CardContent, CardHeader, EmptyState } from '@ca/ui';
import { SearchIcon } from '../icons';
import { panelMessages } from '../messages';
import { PaginationControls } from '../pagination-controls';
import { usePanelStore } from '../panel-context';
import { formatUtcTimestamp, queryAuditLogPage } from '../panel-store';

export function AuditLogPanel(): React.JSX.Element {
  const { state } = usePanelStore();
  const [search, setSearch] = React.useState('');
  const [actionFilter, setActionFilter] = React.useState('');
  const [tableFilter, setTableFilter] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);

  const distinctActions = React.useMemo(
    () => Array.from(new Set(state.auditLogs.map((l) => l.action))).sort(),
    [state.auditLogs],
  );
  const distinctTables = React.useMemo(
    () => Array.from(new Set(state.auditLogs.map((l) => l.target_table))).sort(),
    [state.auditLogs],
  );

  const pageResult = React.useMemo(
    () =>
      queryAuditLogPage(state, {
        page,
        pageSize,
        search,
        action: actionFilter || undefined,
        targetTable: tableFilter || undefined,
      }),
    [state, page, pageSize, search, actionFilter, tableFilter],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.auditLog.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.auditLog.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <SearchIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={panelMessages.auditLog.searchPlaceholder}
                className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={actionFilter}
              aria-label={panelMessages.auditLog.actionFilterLabel}
              onChange={(event) => {
                setActionFilter(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-md border border-input bg-background px-2.5 text-sm"
            >
              <option value="">
                {panelMessages.auditLog.actionFilterLabel}: {panelMessages.common.allOption}
              </option>
              {distinctActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>

            <select
              value={tableFilter}
              aria-label={panelMessages.auditLog.tableFilterLabel}
              onChange={(event) => {
                setTableFilter(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-md border border-input bg-background px-2.5 text-sm"
            >
              <option value="">
                {panelMessages.auditLog.tableFilterLabel}: {panelMessages.common.allOption}
              </option>
              {distinctTables.map((tbl) => (
                <option key={tbl} value={tbl}>
                  {tbl}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {pageResult.items.length === 0 ? (
            <EmptyState
              compact
              title={panelMessages.auditLog.emptyTitle}
              description={panelMessages.auditLog.emptyDescription}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b uppercase text-muted-foreground">
                    <th className="py-2.5 pr-3">{panelMessages.auditLog.headers.timestamp}</th>
                    <th className="py-2.5 pr-3">{panelMessages.auditLog.headers.actor}</th>
                    <th className="py-2.5 pr-3">{panelMessages.auditLog.headers.action}</th>
                    <th className="py-2.5 pr-3">{panelMessages.auditLog.headers.target}</th>
                    <th className="py-2.5">{panelMessages.auditLog.headers.details}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageResult.items.map((entry) => {
                    const actor = state.profiles.find((p) => p.id === entry.actor_id);
                    return (
                      <tr key={entry.id} className="align-top">
                        <td className="py-3 pr-3 whitespace-nowrap text-muted-foreground">
                          {formatUtcTimestamp(entry.created_at)}
                        </td>
                        <td className="py-3 pr-3 font-medium text-foreground">
                          {actor?.name ?? entry.actor_id ?? 'System'}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant="outline">{entry.action}</Badge>
                        </td>
                        <td className="py-3 pr-3 font-mono text-muted-foreground">
                          {entry.target_table}
                          {entry.target_id ? ` (${entry.target_id.slice(0, 8)}…)` : ''}
                        </td>
                        <td className="py-3 font-mono text-muted-foreground">
                          {JSON.stringify(entry.details)}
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
            onPageSizeChange={(next) => {
              setPageSize(next);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
