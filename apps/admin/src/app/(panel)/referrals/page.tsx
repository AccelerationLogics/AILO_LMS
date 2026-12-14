import { ReferralsPanel } from '../../../components/referrals/referrals-panel';
import { RoleGuard } from '../../../components/role-guard';

export default function ReferralsPage(): React.JSX.Element {
  return (
    <RoleGuard route="/referrals">
      <ReferralsPanel />
    </RoleGuard>
  );
}
