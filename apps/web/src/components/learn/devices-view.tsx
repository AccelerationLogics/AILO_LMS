'use client';

import * as React from 'react';
import {
  Badge,
  brandConfig,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  cn,
} from '@ca/ui';
import { evaluateDeviceStatus } from './access-gating';
import type { DevicesRow } from './contracts';
import { AlertTriangleIcon, ShieldIcon, SmartphoneIcon } from './icons';
import { learnMessages } from './messages';
import {
  CURRENT_DEVICE_FINGERPRINT,
  MOCK_DEVICE_META,
  MOCK_DEVICES,
  formatUtcDate,
} from './mock-data';
import {
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type DevicesState = Extract<
  PreviewableStateKey,
  'ready' | 'loading' | 'empty' | 'error' | 'device_limit_hit'
>;
type DeviceSimulationMode = 'within_limit' | 'at_limit' | 'device_limit_hit';

const DEVICES_STATES: readonly DevicesState[] = [
  'ready',
  'loading',
  'empty',
  'error',
  'device_limit_hit',
];

function maskFingerprint(hash: string): string {
  if (hash.length <= 10) {
    return hash;
  }
  return `${hash.slice(0, 8)}...${hash.slice(-4)}`;
}

/**
 * Student device limit monitor (max 2 devices) with explicit device-limit-hit blocking banner and admin reset guidance.
 */
export function DevicesView(): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<DevicesState>('ready');
  const [simMode, setSimMode] = React.useState<DeviceSimulationMode>('at_limit');
  const [resetRequested, setResetRequested] = React.useState(false);

  const effectiveMode: DeviceSimulationMode =
    screenState === 'device_limit_hit' ? 'device_limit_hit' : simMode;

  const devicesList: readonly DevicesRow[] = React.useMemo(() => {
    if (screenState === 'empty') {
      return [];
    }
    if (effectiveMode === 'within_limit') {
      return MOCK_DEVICES.map((row, idx) =>
        idx === 1 ? { ...row, revoked_at: '2026-12-13T20:00:00Z' } : row,
      );
    }
    return MOCK_DEVICES;
  }, [effectiveMode, screenState]);

  const fingerprintToCheck =
    effectiveMode === 'device_limit_hit' ? 'fp_third_tablet_blocked' : CURRENT_DEVICE_FINGERPRINT;
  const evaluation = evaluateDeviceStatus(devicesList, fingerprintToCheck);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.devices.heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.devices.subheading}</p>
        </div>
        <ScreenStateToolbar
          currentState={screenState}
          options={DEVICES_STATES}
          onChange={(next) => {
            setScreenState(next);
            if (next === 'device_limit_hit') {
              setSimMode('device_limit_hit');
            } else if (next === 'ready' && simMode === 'device_limit_hit') {
              setSimMode('at_limit');
            }
          }}
        />
      </div>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="table" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState === 'empty' ? (
        <EmptyState
          title={learnMessages.devices.emptyTitle}
          description={learnMessages.devices.emptyDescription}
        />
      ) : null}

      {screenState !== 'loading' && screenState !== 'error' && screenState !== 'empty' ? (
        <div className="space-y-5">
          {/* Device slot meter & mode simulation */}
          <Card>
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary">
                  <SmartphoneIcon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {learnMessages.devices.slotsUsedLabel}
                  </p>
                  <p className="font-heading text-2xl font-bold tabular-nums">
                    {evaluation.activeCount} / {evaluation.maxDevices}
                  </p>
                </div>
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={learnMessages.devices.simulateLabel}
              >
                {(['within_limit', 'at_limit', 'device_limit_hit'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setSimMode(mode);
                      setScreenState(mode === 'device_limit_hit' ? 'device_limit_hit' : 'ready');
                    }}
                    aria-pressed={effectiveMode === mode}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                      effectiveMode === mode
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {learnMessages.devices.simulateModes[mode]}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {evaluation.limitReached ? (
            <Card className="border-destructive/40 bg-destructive/5" role="alert">
              <CardHeader>
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangleIcon className="h-5 w-5" />
                  <CardTitle className="text-base sm:text-lg">
                    {learnMessages.devices.limitBannerTitle}
                  </CardTitle>
                </div>
                <CardDescription className="text-foreground/80">
                  {learnMessages.devices.limitBannerBody}
                </CardDescription>
              </CardHeader>
            </Card>
          ) : null}

          {/* Admin reset guidance */}
          <Card className="border-dashed">
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldIcon className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">{learnMessages.devices.adminResetTitle}</CardTitle>
              </div>
              <CardDescription>
                {learnMessages.devices.adminResetBody} ({brandConfig.supportEmail})
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={resetRequested}
                onClick={() => setResetRequested(true)}
              >
                {learnMessages.devices.requestResetButton}
              </Button>
              {resetRequested ? (
                <p className="text-xs font-medium text-primary" role="status">
                  {learnMessages.devices.resetRequestedNotice}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Device rows */}
          <div className="space-y-3">
            {devicesList.map((device) => {
              const meta = MOCK_DEVICE_META[device.id];
              const isActive = device.revoked_at === null;

              return (
                <Card key={device.id}>
                  <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-base font-semibold">
                          {meta?.label ?? 'Registered Browser'}
                        </p>
                        <Badge variant={isActive ? 'secondary' : 'outline'}>
                          {isActive
                            ? learnMessages.devices.statusActive
                            : learnMessages.devices.statusRevoked}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {meta ? `${meta.platform} • ${meta.locationHint} • ` : ''}
                        {learnMessages.devices.fingerprintLabel}:{' '}
                        <span className="font-mono">
                          {maskFingerprint(device.fingerprint_hash)}
                        </span>
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground sm:text-right">
                      <p>
                        {learnMessages.devices.lastSeenLabel}: {formatUtcDate(device.last_seen_at)}
                      </p>
                      {device.revoked_at ? (
                        <p>
                          {learnMessages.devices.revokedAtLabel}: {formatUtcDate(device.revoked_at)}
                        </p>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
