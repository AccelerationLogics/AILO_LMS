import { ReportsPanel } from '../../../components/reports/reports-panel';
import { RoleGuard } from '../../../components/role-guard';

export default function ReportsPage(): React.JSX.Element {
  return (
    <RoleGuard route="/reports">
      <ReportsPanel />
    </RoleGuard>
  );
}
