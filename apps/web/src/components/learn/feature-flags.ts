import type { LearnFeatureFlags } from './contracts';

/**
 * Resolves Wave 1/Wave 3 AI study tab feature flags. Both flags default to false so AI features never block launch.
 */
export function getLearnFeatureFlags(
  overrides: Partial<LearnFeatureFlags> = {},
): LearnFeatureFlags {
  const envSummary = process.env.NEXT_PUBLIC_ENABLE_AI_SUMMARY === 'true';
  const envNotes = process.env.NEXT_PUBLIC_ENABLE_AI_NOTES === 'true';

  return {
    aiSummaryEnabled: overrides.aiSummaryEnabled ?? envSummary,
    aiNotesEnabled: overrides.aiNotesEnabled ?? envNotes,
  };
}
