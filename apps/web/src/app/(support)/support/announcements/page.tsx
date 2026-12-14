import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../lib/navigation';
import { webMessages } from '../../../../messages/en';
import { AnnouncementsClient } from '../../../../components/exam/announcements-client';
import { examMessages } from '../../../../components/exam/messages';

export default function SupportAnnouncementsPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.support.announcements.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/support/announcements"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <AnnouncementsClient />
    </SidebarShell>
  );
}
