import { describe, expect, it } from 'vitest';
import { getPanelNavItems } from '../lib/navigation';

describe('apps/admin role-aware navigation placeholder', () => {
  it('shows all administrative modules to admin role', () => {
    const items = getPanelNavItems('admin');
    expect(items.some((item) => item.id === 'audit-log')).toBe(true);
    expect(items.some((item) => item.id === 'coupons')).toBe(true);
  });

  it('restricts faculty role to assigned teaching and evaluation routes', () => {
    const items = getPanelNavItems('faculty');
    const ids = items.map((item) => item.id);
    expect(ids).toEqual(['overview', 'batches', 'evaluations', 'doubts', 'live-classes']);
  });
});
