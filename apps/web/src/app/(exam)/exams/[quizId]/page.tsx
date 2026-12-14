import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../lib/navigation';
import { webMessages } from '../../../../messages/en';
import { ExamPlayerClient } from '../../../../components/exam/exam-player-client';
import { examMessages } from '../../../../components/exam/messages';

interface ExamRunnerPageProps {
  readonly params: Promise<{ readonly quizId: string }>;
}

export default async function ExamRunnerPage({
  params,
}: ExamRunnerPageProps): Promise<React.JSX.Element> {
  const { quizId } = await params;

  return (
    <SidebarShell
      title={examMessages.player.pageTitle}
      navItems={studentShellNavItems}
      currentPath={`/exams/${quizId}`}
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <ExamPlayerClient quizId={quizId} />
    </SidebarShell>
  );
}
