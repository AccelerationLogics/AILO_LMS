import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';
import { AssignmentsListClient } from '../../../components/exam/assignments-list-client';
import { examMessages } from '../../../components/exam/messages';

export default function AssignmentsPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.assignments.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/assignments"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <AssignmentsListClient />
    </SidebarShell>
  );
}
