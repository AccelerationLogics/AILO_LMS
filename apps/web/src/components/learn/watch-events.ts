import type { WatchEventType, WatchEventsRow } from './contracts';

export interface WatchEventInput {
  readonly studentId: string;
  readonly lessonId: string;
  readonly eventType: WatchEventType;
  readonly positionSeconds: number;
  readonly occurredAt?: string;
}

export interface WatchEventBatcherOptions {
  readonly maxBatchSize?: number;
  readonly progressIntervalSeconds?: number;
  readonly maxQueueSize?: number;
  readonly onFlush: (batch: readonly WatchEventsRow[]) => Promise<void> | void;
}

/**
 * Batches player watch events (play, pause, throttled progress, end) to reduce backend write spikes.
 */
export class WatchEventBatcher {
  private readonly maxBatchSize: number;
  private readonly progressIntervalSeconds: number;
  private readonly maxQueueSize: number;
  private readonly onFlush: (batch: readonly WatchEventsRow[]) => Promise<void> | void;

  private queue: WatchEventsRow[] = [];
  private flushedCount = 0;
  private sequence = 0;
  private lastProgressTimestampByKey = new Map<string, number>();

  constructor(options: WatchEventBatcherOptions) {
    this.maxBatchSize = Math.max(1, options.maxBatchSize ?? 5);
    this.progressIntervalSeconds = Math.max(1, options.progressIntervalSeconds ?? 15);
    this.maxQueueSize = Math.max(this.maxBatchSize, options.maxQueueSize ?? 100);
    this.onFlush = options.onFlush;
  }

  async enqueue(input: WatchEventInput): Promise<void> {
    const occurredAt = input.occurredAt ?? new Date().toISOString();
    const safePosition = Math.max(0, Math.floor(input.positionSeconds));
    const key = `${input.studentId}:${input.lessonId}`;
    const eventTimeMs = Date.parse(occurredAt);

    if (input.eventType === 'progress') {
      const lastMs = this.lastProgressTimestampByKey.get(key);
      let pendingProgressIdx = -1;
      for (let idx = this.queue.length - 1; idx >= 0; idx -= 1) {
        const candidate = this.queue[idx];
        if (
          candidate &&
          candidate.student_id === input.studentId &&
          candidate.lesson_id === input.lessonId &&
          candidate.event_type === 'progress'
        ) {
          pendingProgressIdx = idx;
          break;
        }
      }

      if (
        lastMs !== undefined &&
        !Number.isNaN(eventTimeMs) &&
        eventTimeMs - lastMs < this.progressIntervalSeconds * 1000 &&
        pendingProgressIdx >= 0
      ) {
        const existing = this.queue[pendingProgressIdx];
        if (existing) {
          this.queue[pendingProgressIdx] = {
            ...existing,
            position_seconds: safePosition,
            occurred_at: occurredAt,
          };
          return;
        }
      }

      if (!Number.isNaN(eventTimeMs)) {
        this.lastProgressTimestampByKey.set(key, eventTimeMs);
      }
    }

    this.sequence += 1;
    const row: WatchEventsRow = {
      id: `we_${this.sequence}`,
      student_id: input.studentId,
      lesson_id: input.lessonId,
      event_type: input.eventType,
      position_seconds: safePosition,
      occurred_at: occurredAt,
    };

    this.queue.push(row);
    if (this.queue.length > this.maxQueueSize) {
      this.queue.splice(0, this.queue.length - this.maxQueueSize);
    }

    if (this.queue.length >= this.maxBatchSize || input.eventType === 'end') {
      await this.flush();
    }
  }

  async flush(): Promise<number> {
    if (this.queue.length === 0) {
      return 0;
    }

    const batch = [...this.queue];
    this.queue = [];

    try {
      await this.onFlush(batch);
      this.flushedCount += batch.length;
      return batch.length;
    } catch (error) {
      const merged = [...batch, ...this.queue];
      this.queue = merged.slice(-this.maxQueueSize);
      throw error;
    }
  }

  getPendingCount(): number {
    return this.queue.length;
  }

  getFlushedCount(): number {
    return this.flushedCount;
  }

  getPendingEvents(): readonly WatchEventsRow[] {
    return [...this.queue];
  }
}
