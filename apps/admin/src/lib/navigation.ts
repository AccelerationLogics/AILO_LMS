import { type ShellNavItem } from '@ca/ui';
import { adminMessages } from '../messages/en';

export type PanelRole = 'admin' | 'faculty';

export interface RoleAwareNavItem extends ShellNavItem {
  readonly roles: readonly PanelRole[];
}

export const ADMIN_PANEL_NAV_ITEMS: readonly RoleAwareNavItem[] = [
  { id: 'overview', label: adminMessages.nav.dashboard, href: '/', roles: ['admin', 'faculty'] },
  { id: 'courses', label: adminMessages.nav.courses, href: '/courses', roles: ['admin'] },
  {
    id: 'batches',
    label: adminMessages.nav.batches,
    href: '/batches',
    roles: ['admin', 'faculty'],
  },
  { id: 'students', label: adminMessages.nav.students, href: '/students', roles: ['admin'] },
  { id: 'exams', label: adminMessages.nav.exams, href: '/exams', roles: ['admin'] },
  {
    id: 'evaluations',
    label: adminMessages.nav.evaluations,
    href: '/evaluations',
    roles: ['admin', 'faculty'],
  },
  { id: 'doubts', label: adminMessages.nav.doubts, href: '/doubts', roles: ['admin', 'faculty'] },
  {
    id: 'announcements',
    label: adminMessages.nav.announcements,
    href: '/announcements',
    roles: ['admin'],
  },
  {
    id: 'live-classes',
    label: adminMessages.nav.liveClasses,
    href: '/live-classes',
    roles: ['admin', 'faculty'],
  },
  { id: 'coupons', label: adminMessages.nav.coupons, href: '/coupons', roles: ['admin'] },
  { id: 'reports', label: adminMessages.nav.reports, href: '/reports', roles: ['admin'] },
  { id: 'referrals', label: adminMessages.nav.referrals, href: '/referrals', roles: ['admin'] },
  { id: 'audit-log', label: adminMessages.nav.auditLog, href: '/audit-log', roles: ['admin'] },
];

/**
 * Filters panel navigation items for the active role placeholder.
 */
export function getPanelNavItems(role: PanelRole): readonly ShellNavItem[] {
  return ADMIN_PANEL_NAV_ITEMS.filter((item) => item.roles.includes(role)).map(
    ({ roles: _roles, ...item }) => item,
  );
}
