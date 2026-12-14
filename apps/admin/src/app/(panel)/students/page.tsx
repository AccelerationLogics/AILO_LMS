import { RoleGuard } from '../../../components/role-guard';
import { StudentsPanel } from '../../../components/students/students-panel';

export default function StudentsPage(): React.JSX.Element {
  return (
    <RoleGuard route="/students">
      <StudentsPanel />
    </RoleGuard>
  );
}
