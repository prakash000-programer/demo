import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { AssociateLayout } from '../layouts/AssociateLayout';
import { TrainerLayout } from '../layouts/TrainerLayout';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AssessmentsManagementPage } from '../pages/admin/AssessmentsManagementPage';
import { AssociatesManagementPage } from '../pages/admin/AssociatesManagementPage';
import { ClientAccountsPage } from '../pages/admin/ClientAccountsPage';
import { ReadinessMonitoringPage } from '../pages/admin/ReadinessMonitoringPage';
import { TrainersManagementPage } from '../pages/admin/TrainersManagementPage';
import { AssociateAssessmentsPage } from '../pages/associate/AssociateAssessmentsPage';
import { AssociateDashboardPage } from '../pages/associate/AssociateDashboardPage';
import { AssociateProfilePage } from '../pages/associate/AssociateProfilePage';
import { AssociateSkillsPage } from '../pages/associate/AssociateSkillsPage';
import { LearningProgressPage } from '../pages/associate/LearningProgressPage';
import { LearningRecommendationsPage } from '../pages/associate/LearningRecommendationsPage';
import { ReadinessReportPage } from '../pages/associate/ReadinessReportPage';
import { SkillGapAnalysisPage } from '../pages/associate/SkillGapAnalysisPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { NotFoundPage } from '../pages/auth/NotFoundPage';
import { UnauthorizedPage } from '../pages/auth/UnauthorizedPage';
import { DesignSystemPage } from '../pages/shared/DesignSystemPage';
import { AssignedAssociatesPage } from '../pages/trainer/AssignedAssociatesPage';
import { EvaluationsPage } from '../pages/trainer/EvaluationsPage';
import { InterviewHistoryPage } from '../pages/trainer/InterviewHistoryPage';
import { MockInterviewsPage } from '../pages/trainer/MockInterviewsPage';
import { TrainerDashboardPage } from '../pages/trainer/TrainerDashboardPage';
import { ROLES, ROUTES } from '../utils/constants';
import { ProtectedRoute } from './ProtectedRoute';

function DesignSystemShell() {
  return (
    <main className="container-fluid" style={{ padding: 'var(--space-6)' }}>
      <DesignSystemPage />
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />

      {/* Public routes */}
      <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />

      {/* Public Phase 02 Design System preview (static UI samples only) */}
      <Route path={ROUTES.DESIGN_SYSTEM} element={<DesignSystemShell />} />

      {/* ADMIN protected routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route element={<AdminLayout />}>
          <Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />
          <Route path={ROUTES.ADMIN.ACCOUNTS} element={<ClientAccountsPage />} />
          <Route path={ROUTES.ADMIN.ASSOCIATES} element={<AssociatesManagementPage />} />
          <Route path={ROUTES.ADMIN.TRAINERS} element={<TrainersManagementPage />} />
          <Route path={ROUTES.ADMIN.ASSESSMENTS} element={<AssessmentsManagementPage />} />
          <Route path={ROUTES.ADMIN.READINESS} element={<ReadinessMonitoringPage />} />
        </Route>
      </Route>

      {/* ASSOCIATE protected routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ASSOCIATE]} />}>
        <Route element={<AssociateLayout />}>
          <Route path={ROUTES.ASSOCIATE.DASHBOARD} element={<AssociateDashboardPage />} />
          <Route path={ROUTES.ASSOCIATE.PROFILE} element={<AssociateProfilePage />} />
          <Route path={ROUTES.ASSOCIATE.SKILLS} element={<AssociateSkillsPage />} />
          <Route path={ROUTES.ASSOCIATE.SKILL_GAPS} element={<SkillGapAnalysisPage />} />
          <Route path={ROUTES.ASSOCIATE.ASSESSMENTS} element={<AssociateAssessmentsPage />} />
          <Route path={ROUTES.ASSOCIATE.LEARNING} element={<LearningRecommendationsPage />} />
          <Route path={ROUTES.ASSOCIATE.PROGRESS} element={<LearningProgressPage />} />
          <Route path={ROUTES.ASSOCIATE.READINESS} element={<ReadinessReportPage />} />
        </Route>
      </Route>

      {/* TRAINER protected routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINER]} />}>
        <Route element={<TrainerLayout />}>
          <Route path={ROUTES.TRAINER.DASHBOARD} element={<TrainerDashboardPage />} />
          <Route path={ROUTES.TRAINER.ASSOCIATES} element={<AssignedAssociatesPage />} />
          <Route path={ROUTES.TRAINER.INTERVIEWS} element={<MockInterviewsPage />} />
          <Route path={ROUTES.TRAINER.EVALUATIONS} element={<EvaluationsPage />} />
          <Route path={ROUTES.TRAINER.HISTORY} element={<InterviewHistoryPage />} />
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
