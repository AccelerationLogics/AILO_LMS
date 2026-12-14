import { SidebarShell } from '@ca/ui';
import { studentShellNavItems } from '../../../../../../lib/navigation';
import { webMessages } from '../../../../../../messages/en';
import { examMessages } from '../../../../../../components/exam/messages';
import { ResultReviewClient } from '../../../../../../components/exam/result-review-client';

interface ExamResultPageProps {
  readonly params: Promise<{ readonly quizId: string; readonly attemptId: string }>;
}

export default async function ExamResultPage({
  params,
}: ExamResultPageProps): Promise<React.JSX.Element> {
  const { quizId, attemptId } = await params;

  return (
    <SidebarShell
      title={examMessages.results.pageTitle}
      navItems={studentShellNavItems}
      currentPath={`/exams/${quizId}/results/${attemptId}`}
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
    >
      <ResultReviewClient quizId={quizId} attemptId={attemptId} />
    </SidebarShell>
  );
}
