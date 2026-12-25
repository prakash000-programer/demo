export {
  apiClient,
  apiRequest,
  ApiError,
  getAuthMode,
  isApiConfigured,
  setAuthTokenGetter,
  setUnauthorizedHandler,
} from './apiClient';
export { authService, isAuthOperationConfigured } from './authService';
export {
  dashboardService,
  accountService,
  adminAssociateService,
  trainerService,
  assessmentService,
  readinessService,
  isAdminResourceConfigured,
} from './adminService';
export {
  associateDashboardService,
  associateProfileService,
  associateSkillService,
  isAssociateResourceConfigured,
} from './associateService';
export {
  associateAssessmentService,
  learningRecommendationService,
  learningProgressService,
  isLearningResourceConfigured,
} from './associateLearningService';
export {
  trainerDashboardService,
  trainerAssociateService,
  interviewService,
  evaluationService,
  interviewHistoryService,
  associateReadinessService,
  isTrainerResourceConfigured,
} from './trainerPortalService';
