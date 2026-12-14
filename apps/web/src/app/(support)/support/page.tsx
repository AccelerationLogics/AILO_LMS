import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';
import { examMessages } from '../../../components/exam/messages';
import { SupportHubClient } from '../../../components/exam/support-hub-client';

export default function SupportPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.support.hubTitle}
      navItems={studentShellNavItems}
      currentPath="/support"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <SupportHubClient />
    </SidebarShell>
  );
}
