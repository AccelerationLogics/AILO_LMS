import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../lib/navigation';
import { webMessages } from '../../../../messages/en';
import { DoubtsClient } from '../../../../components/exam/doubts-client';
import { examMessages } from '../../../../components/exam/messages';

export default function SupportDoubtsPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.support.doubts.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/support/doubts"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <DoubtsClient />
    </SidebarShell>
  );
}
