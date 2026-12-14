/**
 * Placeholder worker entrypoint for Wave 0.
 * Owned by C4 (runner & assessment jobs) and C5 (integration jobs).
 */
export function getWorkerBootStatus(): {
  readonly status: 'idle';
  readonly queues: readonly string[];
} {
  return {
    status: 'idle',
    queues: [],
  };
}
