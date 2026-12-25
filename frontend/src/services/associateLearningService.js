/**
 * Associate Assessment & Learning REST API integration layer.
 *
 * PENDING BACKEND CONTRACT:
 * No endpoint URLs or schemas are invented here. Configure VITE_API_BASE_URL
 * and the corresponding VITE_ASSOCIATE_* / VITE_LEARNING_* paths in `.env`
 * once the backend team publishes the API specification.
 */
import { apiClient, ApiError, isApiConfigured } from './apiClient';

const PATHS = Object.freeze({
  assessments: (import.meta.env.VITE_ASSOCIATE_ASSESSMENTS_PATH || '').trim(),
  learningRecommendations: (import.meta.env.VITE_LEARNING_RECOMMENDATIONS_PATH || '').trim(),
  learningProgress: (import.meta.env.VITE_LEARNING_PROGRESS_PATH || '').trim(),
});

function pendingContractError(resource) {
  return new ApiError(
    `Backend API endpoint for "${resource}" is not configured yet. Connect the backend contract in .env to load live data.`,
    { status: 501, code: 'API_CONTRACT_PENDING' }
  );
}

export function isLearningResourceConfigured(key) {
  return Boolean(isApiConfigured() && PATHS[key]);
}

function buildQuery(params = {}) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
  );
  if (!entries.length) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

export const associateAssessmentService = {
  async list(params = {}) {
    if (!isLearningResourceConfigured('assessments')) {
      throw pendingContractError('Assessments');
    }
    return apiClient.get(`${PATHS.assessments}${buildQuery(params)}`);
  },
  async getById(assessmentId) {
    if (!isLearningResourceConfigured('assessments')) {
      throw pendingContractError('Assessment Details');
    }
    return apiClient.get(`${PATHS.assessments}/${assessmentId}`);
  },
  async startAttempt(assessmentId) {
    if (!isLearningResourceConfigured('assessments')) {
      throw pendingContractError('Start Assessment Attempt');
    }
    return apiClient.post(`${PATHS.assessments}/${assessmentId}/attempts`);
  },
  async submitAttempt(assessmentId, payload) {
    if (!isLearningResourceConfigured('assessments')) {
      throw pendingContractError('Submit Assessment');
    }
    return apiClient.post(`${PATHS.assessments}/${assessmentId}/submit`, payload);
  },
  async getResult(assessmentId) {
    if (!isLearningResourceConfigured('assessments')) {
      throw pendingContractError('Assessment Result');
    }
    return apiClient.get(`${PATHS.assessments}/${assessmentId}/result`);
  },
};

export const learningRecommendationService = {
  async list(params = {}) {
    if (!isLearningResourceConfigured('learningRecommendations')) {
      throw pendingContractError('Learning Recommendations');
    }
    return apiClient.get(`${PATHS.learningRecommendations}${buildQuery(params)}`);
  },
};

export const learningProgressService = {
  async getProgress() {
    if (!isLearningResourceConfigured('learningProgress')) {
      throw pendingContractError('Learning Progress');
    }
    return apiClient.get(PATHS.learningProgress);
  },
  async updateStatus(activityId, status) {
    if (!isLearningResourceConfigured('learningProgress')) {
      throw pendingContractError('Update Learning Progress');
    }
    return apiClient.patch(`${PATHS.learningProgress}/${activityId}`, { status });
  },
};
