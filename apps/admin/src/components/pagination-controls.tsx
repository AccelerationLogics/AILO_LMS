'use client';

import * as React from 'react';
import { Button } from '@ca/ui';
import { panelMessages } from './messages';

export interface PaginationControlsProps {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly pageSize: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
  readonly onPageChange: (nextPage: number) => void;
  readonly onPageSizeChange?: (nextPageSize: number) => void;
}

export function PaginationControls({
  page,
  totalPages,
  totalCount,
  pageSize,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  onPageSizeChange,
}: PaginationControlsProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-xs text-muted-foreground">
        {panelMessages.common.showingLabel}{' '}
        <span className="font-medium text-foreground">{totalCount}</span>{' '}
        {panelMessages.common.recordsLabel} · {panelMessages.common.pageSummaryPrefix}{' '}
        <span className="font-medium text-foreground">{page}</span> {panelMessages.common.ofLabel}{' '}
        <span className="font-medium text-foreground">{totalPages}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onPageSizeChange ? (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{panelMessages.students.pageSizeLabel}</span>
            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        ) : null}

        <Button
          size="sm"
          variant="outline"
          disabled={!hasPreviousPage}
          onClick={() => onPageChange(page - 1)}
        >
          {panelMessages.common.previousPage}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          {panelMessages.common.nextPage}
        </Button>
      </div>
    </div>
  );
}
