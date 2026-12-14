export const adminMessages = {
  meta: {
    titleSuffix: 'Admin & Faculty Panel',
    description: 'Course builder, student management, evaluations, and institute analytics.',
  },
  nav: {
    ariaLabel: 'Admin panel navigation',
    openMenu: 'Open panel navigation',
    closeMenu: 'Close panel navigation',
    dashboard: 'Overview',
    courses: 'Courses',
    batches: 'Batches',
    students: 'Students',
    exams: 'Mock Tests',
    evaluations: 'Evaluations',
    doubts: 'Doubts',
    announcements: 'Announcements',
    liveClasses: 'Live Classes',
    coupons: 'Coupons',
    reports: 'Reports',
    referrals: 'Referrals',
    auditLog: 'Audit Log',
  },
  roles: {
    admin: 'Admin View',
    faculty: 'Faculty View',
    footerNote: 'Role-scoped navigation placeholder (Wave 0)',
  },
  panel: {
    title: 'Institute Control Panel',
    badge: 'Wave 0 Shell',
    heading: 'Admin & Faculty Workspace Ready',
    subheading:
      'G4 will build the course builder, batch controls, test authoring, PDF evaluation annotator, and analytics screens inside (panel).',
    emptyTitle: 'Panel modules coming in Wave 1',
    emptyDescription:
      'Role-based access will restrict faculty to assigned batches and require confirmation + audit logging for destructive actions.',
  },
} as const;
