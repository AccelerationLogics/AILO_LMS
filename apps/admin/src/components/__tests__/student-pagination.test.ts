import { describe, expect, it } from 'vitest';
import { createInitialPanelState, queryStudentsPage } from '../panel-store';

describe('student table server-style pagination and search slicing', () => {
  it('slices deterministic pages across 100+ seeded student records', () => {
    const state = createInitialPanelState();
    const page1 = queryStudentsPage(state, {
      page: 1,
      pageSize: 20,
      search: '',
      status: 'all',
    });
    const page2 = queryStudentsPage(state, {
      page: 2,
      pageSize: 20,
      search: '',
      status: 'all',
    });

    expect(page1.totalCount).toBeGreaterThanOrEqual(100);
    expect(page1.items).toHaveLength(20);
    expect(page2.items).toHaveLength(20);
    expect(page1.hasPreviousPage).toBe(false);
    expect(page1.hasNextPage).toBe(true);
    expect(page2.hasPreviousPage).toBe(true);
    expect(page1.items[0]?.profile.id).not.toBe(page2.items[0]?.profile.id);
  });

  it('clamps out-of-range page numbers and page sizes safely', () => {
    const state = createInitialPanelState();
    const lastPage = queryStudentsPage(state, {
      page: 999,
      pageSize: 25,
      search: '',
      status: 'all',
    });

    expect(lastPage.page).toBe(lastPage.totalPages);
    expect(lastPage.hasNextPage).toBe(false);
    expect(lastPage.items.length).toBeGreaterThan(0);
    expect(lastPage.items.length).toBeLessThanOrEqual(25);
  });

  it('filters by search query (name, phone, email) and status', () => {
    const state = createInitialPanelState();
    const byName = queryStudentsPage(state, {
      page: 1,
      pageSize: 20,
      search: 'aarav',
      status: 'all',
    });

    expect(byName.totalCount).toBeGreaterThanOrEqual(1);
    expect(
      byName.items.every(
        (item) =>
          item.profile.name.toLowerCase().includes('aarav') ||
          (item.profile.email ?? '').toLowerCase().includes('aarav') ||
          (item.profile.phone ?? '').includes('aarav'),
      ),
    ).toBe(true);

    const blockedOnly = queryStudentsPage(state, {
      page: 1,
      pageSize: 20,
      search: '',
      status: 'blocked',
    });
    expect(blockedOnly.totalCount).toBeGreaterThanOrEqual(1);
    expect(blockedOnly.items.every((item) => item.accountState.isBlocked)).toBe(true);
  });
});
