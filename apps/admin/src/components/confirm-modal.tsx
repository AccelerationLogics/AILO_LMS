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
} from '@ca/ui';
import { ShieldAlertIcon } from './icons';
import { panelMessages } from './messages';

export interface ConfirmActionModalProps {
  readonly open: boolean;
  readonly title: string;
  readonly description: string;
  readonly targetSummary: string;
  readonly confirmLabel?: string;
  readonly variant?: 'destructive' | 'default';
  readonly onConfirm: (reason: string) => void;
  readonly onCancel: () => void;
}

export function ConfirmActionModal({
  open,
  title,
  description,
  targetSummary,
  confirmLabel = panelMessages.common.confirm,
  variant = 'destructive',
  onConfirm,
  onCancel,
}: ConfirmActionModalProps): React.JSX.Element | null {
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setReason('');
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
    >
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={variant === 'destructive' ? 'destructive' : 'accent'}>
              {panelMessages.common.requiredConfirmLabel}
            </Badge>
          </div>
          <CardTitle id="confirm-action-title" className="flex items-center gap-2 pt-2">
            <ShieldAlertIcon
              className={
                variant === 'destructive' ? 'h-5 w-5 text-destructive' : 'h-5 w-5 text-primary'
              }
            />
            <span>{title}</span>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="rounded-md border bg-secondary/40 px-3 py-2 text-sm font-medium text-foreground">
            {targetSummary}
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              {panelMessages.common.reasonLabel}
            </span>
            <input
              type="text"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={panelMessages.common.reasonPlaceholder}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <p className="text-xs text-muted-foreground">{panelMessages.common.auditLoggedHint}</p>
        </CardContent>

        <CardFooter className="justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            {panelMessages.common.cancel}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            onClick={() => onConfirm(reason)}
          >
            {confirmLabel}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
