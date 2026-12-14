import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../../lib/navigation';
import { webMessages } from '../../../../../messages/en';
import { LeaderboardClient } from '../../../../../components/exam/leaderboard-client';
import { examMessages } from '../../../../../components/exam/messages';

interface ExamLeaderboardPageProps {
  readonly params: Promise<{ readonly quizId: string }>;
}

export default async function ExamLeaderboardPage({
  params,
}: ExamLeaderboardPageProps): Promise<React.JSX.Element> {
  const { quizId } = await params;

  return (
    <SidebarShell
      title={examMessages.leaderboard.pageTitle}
      navItems={studentShellNavItems}
      currentPath={`/exams/${quizId}/leaderboard`}
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <LeaderboardClient quizId={quizId} />
    </SidebarShell>
  );
}
