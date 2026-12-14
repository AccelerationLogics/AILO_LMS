import { CouponsPanel } from '../../../components/coupons/coupons-panel';
import { RoleGuard } from '../../../components/role-guard';

export default function CouponsPage(): React.JSX.Element {
  return (
    <RoleGuard route="/coupons">
      <CouponsPanel />
    </RoleGuard>
  );
}
