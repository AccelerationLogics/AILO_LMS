import { AuditLogPanel } from '../../../components/audit-log/audit-log-panel';
import { RoleGuard } from '../../../components/role-guard';

export default function AuditLogPage(): React.JSX.Element {
  return (
    <RoleGuard route="/audit-log">
      <AuditLogPanel />
    </RoleGuard>
  );
}
