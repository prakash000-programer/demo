import { DashboardLayout } from './DashboardLayout';
import { TRAINER_NAV_ITEMS } from './navigationConfig';

export function TrainerLayout() {
  return (
    <DashboardLayout
      portalTitle="Trainer Workspace"
      roleLabel="Trainer"
      navItems={TRAINER_NAV_ITEMS}
    />
  );
}
