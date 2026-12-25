import { DashboardLayout } from './DashboardLayout';
import { ASSOCIATE_NAV_ITEMS } from './navigationConfig';

export function AssociateLayout() {
  return (
    <DashboardLayout
      portalTitle="Associate Workspace"
      roleLabel="Associate"
      navItems={ASSOCIATE_NAV_ITEMS}
    />
  );
}
