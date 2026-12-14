import { EmptyState, SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';

export default function CoursesPlaceholderPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={webMessages.placeholders.learnTitle}
      navItems={studentShellNavItems}
      currentPath="/courses"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <EmptyState
        title={webMessages.placeholders.learnEmptyTitle}
        description={webMessages.placeholders.learnEmptyDescription}
      />
    </SidebarShell>
  );
}
