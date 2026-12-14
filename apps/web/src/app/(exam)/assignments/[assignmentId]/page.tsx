import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../lib/navigation';
import { webMessages } from '../../../../messages/en';
import { AssignmentDetailClient } from '../../../../components/exam/assignment-detail-client';
import { examMessages } from '../../../../components/exam/messages';

interface AssignmentDetailPageProps {
  readonly params: Promise<{ readonly assignmentId: string }>;
}

export default async function AssignmentDetailPage({
  params,
}: AssignmentDetailPageProps): Promise<React.JSX.Element> {
  const { assignmentId } = await params;

  return (
    <SidebarShell
      title={examMessages.assignments.detail.pageTitle}
      navItems={studentShellNavItems}
      currentPath={`/assignments/${assignmentId}`}
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <AssignmentDetailClient assignmentId={assignmentId} />
    </SidebarShell>
  );
}
