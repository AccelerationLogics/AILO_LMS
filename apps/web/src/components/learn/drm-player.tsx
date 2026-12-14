'use client';

import * as React from 'react';
import { Badge, Button } from '@ca/ui';
import type { ProfilesRow, WatchEventsRow } from './contracts';
import {
  CheckCircleIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  ShieldIcon,
} from './icons';
import { learnMessages } from './messages';
import { formatDurationSeconds } from './mock-data';
import { WatchEventBatcher } from './watch-events';
import {
  buildWatermarkPayload,
  computeWatermarkPosition,
  isWatermarkStyleTampered,
} from './watermark';

export interface DrmPlayerProps {
  readonly student: Pick<ProfilesRow, 'id' | 'name' | 'phone'>;
  readonly lessonId: string;
  readonly lessonTitle: string;
  readonly providerRef: string;
  readonly durationSeconds: number;
  readonly initialPositionSeconds: number;
  readonly initialCompleted: boolean;
  readonly onMarkCompleted: () => void;
}

/**
 * Wave 1 VdoCipher DRM placeholder player with fullscreen-safe, tamper-resistant moving watermark and batched watch events.
 */
export function DrmPlayer({
  student,
  lessonId,
  lessonTitle,
  providerRef,
  durationSeconds,
  initialPositionSeconds,
  initialCompleted,
  onMarkCompleted,
}: DrmPlayerProps): React.JSX.Element {
  const safeDuration = Math.max(60, durationSeconds);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [positionSeconds, setPositionSeconds] = React.useState(() =>
    Math.min(safeDuration, Math.max(0, initialPositionSeconds)),
  );
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [completed, setCompleted] = React.useState(initialCompleted);
  const [watermarkStep, setWatermarkStep] = React.useState(0);
  const [watermarkKey, setWatermarkKey] = React.useState(0);
  const [tamperRecovered, setTamperRecovered] = React.useState(false);
  const [pendingCount, setPendingCount] = React.useState(0);
  const [flushedCount, setFlushedCount] = React.useState(0);
  const [lastBatchLog, setLastBatchLog] = React.useState<readonly WatchEventsRow[]>([]);

  const playerContainerRef = React.useRef<HTMLDivElement | null>(null);
  const watermarkRef = React.useRef<HTMLDivElement | null>(null);
  const positionRef = React.useRef(positionSeconds);
  positionRef.current = positionSeconds;

  const batcherRef = React.useRef<WatchEventBatcher | null>(null);
  if (!batcherRef.current) {
    batcherRef.current = new WatchEventBatcher({
      maxBatchSize: 5,
      progressIntervalSeconds: 15,
      onFlush: async (batch) => {
        setLastBatchLog((prev) => [...batch, ...prev].slice(0, 6));
      },
    });
  }

  const syncBatcherCounters = React.useCallback((): void => {
    if (!batcherRef.current) {
      return;
    }
    setPendingCount(batcherRef.current.getPendingCount());
    setFlushedCount(batcherRef.current.getFlushedCount());
  }, []);

  const recordWatchEvent = React.useCallback(
    async (eventType: 'play' | 'pause' | 'progress' | 'end', pos: number): Promise<void> => {
      if (!batcherRef.current) {
        return;
      }
      await batcherRef.current.enqueue({
        studentId: student.id,
        lessonId,
        eventType,
        positionSeconds: pos,
      });
      syncBatcherCounters();
    },
    [lessonId, student.id, syncBatcherCounters],
  );

  // Reset position when switching lessons.
  React.useEffect(() => {
    setIsPlaying(false);
    setCompleted(initialCompleted);
    setPositionSeconds(Math.min(safeDuration, Math.max(0, initialPositionSeconds)));
  }, [initialCompleted, initialPositionSeconds, lessonId, safeDuration]);

  // Flush pending watch events on unmount or tab hide.
  React.useEffect(() => {
    const handleVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden' && batcherRef.current) {
        void batcherRef.current.flush().then(syncBatcherCounters);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (batcherRef.current) {
        void batcherRef.current.flush().catch(() => undefined);
      }
    };
  }, [syncBatcherCounters]);

  // Simulate playback clock & periodic progress batching.
  React.useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const interval = window.setInterval(() => {
      setPositionSeconds((prev) => {
        const next = Math.min(safeDuration, prev + 1);
        if (next >= safeDuration) {
          setIsPlaying(false);
          setCompleted(true);
          onMarkCompleted();
          void recordWatchEvent('end', next);
        } else if (next % 15 === 0) {
          void recordWatchEvent('progress', next);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isPlaying, onMarkCompleted, recordWatchEvent, safeDuration]);

  // Move watermark periodically so it cannot be masked statically.
  React.useEffect(() => {
    const moveInterval = window.setInterval(() => {
      setWatermarkStep((prev) => prev + 1);
    }, 3500);
    return () => window.clearInterval(moveInterval);
  }, []);

  // Track Fullscreen API transitions.
  React.useEffect(() => {
    const onFsChange = (): void => {
      setIsFullscreen(document.fullscreenElement === playerContainerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Tamper-resistance: restore watermark if removed or hidden via CSS/DevTools.
  React.useEffect(() => {
    const container = playerContainerRef.current;
    if (!container || typeof MutationObserver === 'undefined') {
      return;
    }

    const inspectAndRestore = (): void => {
      const node = watermarkRef.current;
      if (!node || !container.contains(node)) {
        setTamperRecovered(true);
        setWatermarkKey((prev) => prev + 1);
        return;
      }

      const inlineTampered = isWatermarkStyleTampered({
        display: node.style.display,
        visibility: node.style.visibility,
        opacity: node.style.opacity,
      });
      const computed = window.getComputedStyle(node);
      const computedTampered = isWatermarkStyleTampered({
        display: computed.display,
        visibility: computed.visibility,
        opacity: computed.opacity,
      });

      if (inlineTampered || computedTampered || node.hasAttribute('hidden')) {
        node.removeAttribute('hidden');
        node.style.display = 'flex';
        node.style.visibility = 'visible';
        node.style.opacity = '0.68';
        node.style.zIndex = '2147483647';
        setTamperRecovered(true);
        setWatermarkKey((prev) => prev + 1);
      }
    };

    const observer = new MutationObserver(() => {
      inspectAndRestore();
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });

    const guardTimer = window.setInterval(inspectAndRestore, 2000);
    return () => {
      observer.disconnect();
      window.clearInterval(guardTimer);
    };
  }, [watermarkKey]);

  const watermarkPayload = React.useMemo(
    () => buildWatermarkPayload(student, `drm-${lessonId.slice(0, 8)}`),
    [lessonId, student],
  );
  const watermarkPos = React.useMemo(
    () => computeWatermarkPosition(watermarkStep),
    [watermarkStep],
  );

  const togglePlay = (): void => {
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    void recordWatchEvent(nextPlaying ? 'play' : 'pause', positionRef.current);
  };

  const handleSeek = (nextSeconds: number): void => {
    const clamped = Math.min(safeDuration, Math.max(0, Math.floor(nextSeconds)));
    setPositionSeconds(clamped);
    void recordWatchEvent('progress', clamped);
  };

  const toggleFullscreen = async (): Promise<void> => {
    const target = playerContainerRef.current;
    if (!target) {
      return;
    }
    try {
      if (document.fullscreenElement === target && document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleManualFlush = async (): Promise<void> => {
    if (!batcherRef.current) {
      return;
    }
    await batcherRef.current.flush();
    syncBatcherCounters();
  };

  const progressPct = Math.round((positionSeconds / safeDuration) * 100);

  return (
    <div className="space-y-3">
      {/* Fullscreen container includes BOTH the video surface and moving watermark overlay */}
      <div
        ref={playerContainerRef}
        data-testid="drm-player-container"
        className={
          isFullscreen
            ? 'relative flex h-screen w-screen flex-col justify-between overflow-hidden bg-slate-950 text-white'
            : 'relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded-xl border bg-slate-950 text-white shadow-sm'
        }
      >
        {/* Top DRM Status Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/75 to-transparent px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <Badge variant="accent" className="gap-1">
              <ShieldIcon className="h-3 w-3" />
              {learnMessages.lesson.drmPlayerBadge}
            </Badge>
            <span className="hidden font-mono text-[11px] text-slate-300 sm:inline">
              {providerRef}
            </span>
          </div>
          <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] text-slate-200">
            {learnMessages.lesson.watermarkActiveLabel}
          </span>
        </div>

        {/* Simulated Video Viewport */}
        <div className="relative z-0 flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="max-w-lg font-heading text-base font-semibold text-white sm:text-xl">
            {lessonTitle}
          </p>
          <p className="mt-1.5 text-xs text-slate-300">
            {isPlaying ? 'Streaming DRM Video (Simulated Wave 1 Playback)' : 'Playback Paused'} •{' '}
            {formatDurationSeconds(positionSeconds)} / {formatDurationSeconds(safeDuration)}
          </p>
          <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Tamper-resistant Moving Watermark Overlay inside Fullscreen Container */}
        <div
          key={watermarkKey}
          ref={watermarkRef}
          data-testid="drm-watermark-overlay"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${watermarkPos.leftPercent}%`,
            top: `${watermarkPos.topPercent}%`,
            transform: `rotate(${watermarkPos.rotationDeg}deg)`,
            zIndex: 2147483647,
            display: 'flex',
            visibility: 'visible',
            opacity: 0.68,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
          className="flex-col rounded border border-white/25 bg-black/45 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm backdrop-blur-[1px] transition-all duration-700"
        >
          <span>{watermarkPayload.label}</span>
          <span className="font-mono text-[10px] text-amber-200/90">
            {watermarkPayload.sessionRef}
          </span>
        </div>

        {/* Player Controls */}
        <div className="relative z-10 space-y-2 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-4 py-3">
          <input
            type="range"
            min={0}
            max={safeDuration}
            value={positionSeconds}
            onChange={(event) => handleSeek(Number(event.target.value))}
            aria-label="Seek lecture timeline"
            className="h-1.5 w-full cursor-pointer accent-amber-400"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={togglePlay}
                className="h-8 gap-1.5 bg-white/15 text-white hover:bg-white/25"
              >
                {isPlaying ? (
                  <PauseIcon className="h-3.5 w-3.5" />
                ) : (
                  <PlayIcon className="h-3.5 w-3.5" />
                )}
                {isPlaying ? learnMessages.lesson.pause : learnMessages.lesson.play}
              </Button>
              <span className="font-mono tabular-nums text-slate-200">
                {formatDurationSeconds(positionSeconds)} / {formatDurationSeconds(safeDuration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCompleted(true);
                  onMarkCompleted();
                  void recordWatchEvent('end', positionSeconds);
                }}
                className="h-8 gap-1.5 bg-white/15 text-white hover:bg-white/25"
              >
                <CheckCircleIcon className="h-3.5 w-3.5" />
                {completed
                  ? learnMessages.lesson.completedBadge
                  : learnMessages.lesson.markComplete}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => void toggleFullscreen()}
                aria-label={
                  isFullscreen
                    ? learnMessages.lesson.exitFullscreen
                    : learnMessages.lesson.enterFullscreen
                }
                className="h-8 gap-1.5 bg-white/15 text-white hover:bg-white/25"
              >
                {isFullscreen ? (
                  <MinimizeIcon className="h-3.5 w-3.5" />
                ) : (
                  <MaximizeIcon className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen
                    ? learnMessages.lesson.exitFullscreen
                    : learnMessages.lesson.enterFullscreen}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {tamperRecovered ? (
        <p className="text-xs font-medium text-amber-700" role="status">
          {learnMessages.lesson.tamperRestoredNotice}
        </p>
      ) : null}

      {/* Watch-event batch queue visibility */}
      <div className="flex flex-col justify-between gap-2 rounded-lg border bg-card px-4 py-2.5 text-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-foreground">
            {learnMessages.lesson.watchQueueTitle}:
          </span>
          <span className="tabular-nums text-muted-foreground">
            {pendingCount} {learnMessages.lesson.watchQueuePending}
          </span>
          <span className="tabular-nums text-muted-foreground">
            • {flushedCount} {learnMessages.lesson.watchQueueFlushed}
          </span>
          {lastBatchLog[0] ? (
            <span className="hidden font-mono text-[11px] text-muted-foreground md:inline">
              Last: {lastBatchLog[0].event_type} @ {lastBatchLog[0].position_seconds}s
            </span>
          ) : null}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pendingCount === 0}
          onClick={() => void handleManualFlush()}
          className="h-7 gap-1 px-2.5 text-xs"
        >
          <RefreshIcon className="h-3 w-3" />
          {learnMessages.lesson.flushQueueNow}
        </Button>
      </div>
    </div>
  );
}
