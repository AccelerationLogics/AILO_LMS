import { EmptyState, SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../lib/navigation';
import { webMessages } from '../../../messages/en';

export default function ExamsPlaceholderPage(): React.JSX.Element {
  return (
    <SidebarShell
      title={webMessages.placeholders.examTitle}
      navItems={studentShellNavItems}
      currentPath="/exams"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <EmptyState
        title={webMessages.placeholders.examEmptyTitle}
        description={webMessages.placeholders.examEmptyDescription}
      />
    </SidebarShell>
  );
}
