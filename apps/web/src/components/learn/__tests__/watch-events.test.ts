import { describe, expect, it, vi } from 'vitest';
import type { WatchEventsRow } from '../contracts';
import { WatchEventBatcher } from '../watch-events';

describe('Watch-event batch queue', () => {
  it('batches events and auto-flushes once maxBatchSize is reached', async () => {
    const flushedBatches: Array<readonly WatchEventsRow[]> = [];
    const batcher = new WatchEventBatcher({
      maxBatchSize: 3,
      progressIntervalSeconds: 15,
      onFlush: async (batch) => {
        flushedBatches.push(batch);
      },
    });

    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'play',
      positionSeconds: 12.7,
      occurredAt: '2026-12-14T06:00:00Z',
    });
    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'progress',
      positionSeconds: 30.2,
      occurredAt: '2026-12-14T06:00:18Z',
    });

    expect(batcher.getPendingCount()).toBe(2);
    expect(flushedBatches).toHaveLength(0);

    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'pause',
      positionSeconds: 45.9,
      occurredAt: '2026-12-14T06:00:34Z',
    });

    expect(batcher.getPendingCount()).toBe(0);
    expect(flushedBatches).toHaveLength(1);
    expect(flushedBatches[0]).toHaveLength(3);
    expect(flushedBatches[0]?.[0]?.position_seconds).toBe(12);
    expect(flushedBatches[0]?.[2]?.position_seconds).toBe(45);
    expect(batcher.getFlushedCount()).toBe(3);
  });

  it('throttles frequent progress events while preserving play/pause/end transitions', async () => {
    const flushed: WatchEventsRow[] = [];
    const batcher = new WatchEventBatcher({
      maxBatchSize: 10,
      progressIntervalSeconds: 15,
      onFlush: async (batch) => {
        flushed.push(...batch);
      },
    });

    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'play',
      positionSeconds: 0,
      occurredAt: '2026-12-14T06:00:00Z',
    });
    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'progress',
      positionSeconds: 5,
      occurredAt: '2026-12-14T06:00:05Z',
    });
    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'progress',
      positionSeconds: 10,
      occurredAt: '2026-12-14T06:00:10Z',
    });

    expect(batcher.getPendingCount()).toBe(2);

    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'end',
      positionSeconds: 120,
      occurredAt: '2026-12-14T06:02:00Z',
    });

    expect(batcher.getPendingCount()).toBe(0);
    expect(flushed.map((e) => e.event_type)).toEqual(['play', 'progress', 'end']);
    expect(flushed[1]?.position_seconds).toBe(10);
  });

  it('re-queues unacknowledged events when flush fails', async () => {
    const onFlush = vi
      .fn<(batch: readonly WatchEventsRow[]) => Promise<void>>()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(undefined);

    const batcher = new WatchEventBatcher({
      maxBatchSize: 5,
      onFlush,
    });

    await batcher.enqueue({
      studentId: 's1',
      lessonId: 'l1',
      eventType: 'play',
      positionSeconds: 10,
      occurredAt: '2026-12-14T06:00:00Z',
    });

    await expect(batcher.flush()).rejects.toThrow('network down');
    expect(batcher.getPendingCount()).toBe(1);
    expect(batcher.getFlushedCount()).toBe(0);

    const sent = await batcher.flush();
    expect(sent).toBe(1);
    expect(batcher.getPendingCount()).toBe(0);
    expect(batcher.getFlushedCount()).toBe(1);
  });
});
