import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../lib/navigation';
import { webMessages } from '../../../../messages/en';
import { LiveClassesClient } from '../../../../components/exam/live-classes-client';
import { examMessages } from '../../../../components/exam/messages';

export default function SupportLiveClassesPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.support.liveClasses.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/support/live-classes"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <LiveClassesClient />
    </SidebarShell>
  );
}
