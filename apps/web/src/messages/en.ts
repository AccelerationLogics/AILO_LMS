export const webMessages = {
  meta: {
    titleSuffix: 'Student Portal',
    description: 'CA Foundation, Intermediate, and Final online learning and mock exam platform.',
  },
  nav: {
    ariaLabel: 'Student navigation',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    home: 'Overview',
    courses: 'Courses',
    exams: 'Mock Exams',
    support: 'Doubts & Live',
    login: 'Sign In',
  },
  home: {
    pageTitle: 'Student Portal',
    badge: 'Wave 0 Shell',
    heading: 'CA Learning & Assessment Portal',
    subheading:
      'Responsive shell ready for course catalogues, protected lectures, timed mock exams, and live classes.',
    ctaBrowse: 'Browse Courses',
    ctaLogin: 'Student Sign In',
    sections: {
      learnTitle: 'Learning & Lectures',
      learnDescription: 'Course catalogue, DRM video lessons, progress tracking, and GST billing.',
      learnCta: 'Open Courses Shell',
      examTitle: 'Timed Mock Exams',
      examDescription: 'Lightweight exam runner, 30s autosave, leaderboards, and answer sheets.',
      examCta: 'Open Exams Shell',
      supportTitle: 'Doubts & Live Classes',
      supportDescription: 'Lesson discussions, announcements, notifications, and Meet schedules.',
      supportCta: 'Open Support Shell',
      authTitle: 'Phone OTP Access',
      authDescription: 'Passwordless OTP login, 2-device limits, and session controls.',
      authCta: 'Open Login Shell',
    },
  },
  placeholders: {
    authTitle: 'Student Sign In',
    authEmptyTitle: 'Phone OTP login coming in Wave 1',
    authEmptyDescription:
      'C2 (@ca/auth) will wire phone OTP verification, device limits, and session tokens into this route group.',
    learnTitle: 'Course Catalogue & Learning',
    learnEmptyTitle: 'Student learning screens coming in Wave 1',
    learnEmptyDescription:
      'G2 will build the dashboard, course detail, VdoCipher player with moving watermark, and checkout here.',
    examTitle: 'Mock Exams & Assessments',
    examEmptyTitle: 'Exam room coming in Wave 1',
    examEmptyDescription:
      'G3 will implement the lightweight timed exam player, autosave, results, and answer sheet upload here.',
    supportTitle: 'Doubts, Live Classes & Notifications',
    supportEmptyTitle: 'Community and live class hub coming in Wave 1',
    supportEmptyDescription:
      'G3 and C5 will connect lesson doubts, batch announcements, notifications, and Meet class links here.',
  },
  footer: {
    needHelp: 'Need support?',
  },
} as const;
