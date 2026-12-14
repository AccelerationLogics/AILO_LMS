import { EmptyState, SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';

export default function SupportPlaceholderPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={webMessages.placeholders.supportTitle}
      navItems={studentShellNavItems}
      currentPath="/support"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <EmptyState
        title={webMessages.placeholders.supportEmptyTitle}
        description={webMessages.placeholders.supportEmptyDescription}
      />
    </SidebarShell>
  );
}
