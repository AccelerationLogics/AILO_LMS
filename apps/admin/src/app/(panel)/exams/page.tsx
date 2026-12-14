import { ExamsPanel } from '../../../components/exams/exams-panel';
import { RoleGuard } from '../../../components/role-guard';

export default function ExamsPage(): React.JSX.Element {
  return (
    <RoleGuard route="/exams">
      <ExamsPanel />
    </RoleGuard>
  );
}
