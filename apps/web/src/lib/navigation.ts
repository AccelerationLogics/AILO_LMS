import { type ShellNavItem } from '@ca/ui';
import { webMessages } from '../messages/en';

export const studentShellNavItems: readonly ShellNavItem[] = [
  { id: 'home', label: webMessages.nav.home, href: '/' },
  { id: 'courses', label: webMessages.nav.courses, href: '/courses' },
  { id: 'exams', label: webMessages.nav.exams, href: '/exams' },
  { id: 'support', label: webMessages.nav.support, href: '/support' },
  { id: 'login', label: webMessages.nav.login, href: '/login' },
];
