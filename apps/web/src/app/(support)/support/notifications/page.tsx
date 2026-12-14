import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../lib/navigation';
import { webMessages } from '../../../../messages/en';
import { examMessages } from '../../../../components/exam/messages';
import { NotificationsClient } from '../../../../components/exam/notifications-client';

export default function SupportNotificationsPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={examMessages.support.notifications.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/support/notifications"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <NotificationsClient />
    </SidebarShell>
  );
}
