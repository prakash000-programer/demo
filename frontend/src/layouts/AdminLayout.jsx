import { DashboardLayout } from './DashboardLayout';
import { ADMIN_NAV_ITEMS } from './navigationConfig';

export function AdminLayout() {
  return (
    <DashboardLayout
      portalTitle="Admin Workspace"
      roleLabel="Admin"
      navItems={ADMIN_NAV_ITEMS}
    />
  );
}
