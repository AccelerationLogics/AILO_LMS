import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';
import { ExamsHubClient } from '../../../components/exam/exams-hub-client';
import { examMessages } from '../../../components/exam/messages';

export default function ExamsPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.hub.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/exams"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <ExamsHubClient />
    </SidebarShell>
  );
}
