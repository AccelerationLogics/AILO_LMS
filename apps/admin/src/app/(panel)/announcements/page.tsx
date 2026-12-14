import { AnnouncementsPanel } from '../../../components/announcements/announcements-panel';
import { RoleGuard } from '../../../components/role-guard';

export default function AnnouncementsPage(): React.JSX.Element {
  return (
    <RoleGuard route="/announcements">
      <AnnouncementsPanel />
    </RoleGuard>
  );
}
