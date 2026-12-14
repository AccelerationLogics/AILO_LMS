import { EmptyState, SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';

export default function LoginPlaceholderPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={webMessages.placeholders.authTitle}
      navItems={studentShellNavItems}
      currentPath="/login"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <EmptyState
        title={webMessages.placeholders.authEmptyTitle}
        description={webMessages.placeholders.authEmptyDescription}
      />
    </SidebarShell>
  );
}
