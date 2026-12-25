/**
 * Trainer & Associate Readiness REST API integration layer.
 *
 * PENDING BACKEND CONTRACT:
 * No endpoint URLs or schemas are invented here. Configure VITE_API_BASE_URL
 * and the corresponding VITE_TRAINER_* / VITE_ASSOCIATE_READINESS_PATH variables
 * in `.env` once the backend team publishes the API specification.
 */
import { apiClient, ApiError, isApiConfigured } from './apiClient';

const PATHS = Object.freeze({
  dashboard: (import.meta.env.VITE_TRAINER_DASHBOARD_PATH || '').trim(),
  associates: (import.meta.env.VITE_TRAINER_ASSOCIATES_PATH || '').trim(),
  interviews: (import.meta.env.VITE_TRAINER_INTERVIEWS_PATH || '').trim(),
  evaluations: (import.meta.env.VITE_TRAINER_EVALUATIONS_PATH || '').trim(),
  history: (import.meta.env.VITE_TRAINER_HISTORY_PATH || '').trim(),
  associateReadiness: (import.meta.env.VITE_ASSOCIATE_READINESS_PATH || '').trim(),
});

function pendingContractError(resource) {
  return new ApiError(
    `Backend API endpoint for "${resource}" is not configured yet. Connect the backend contract in .env to load live data.`,
    { status: 501, code: 'API_CONTRACT_PENDING' }
  );
}

export function isTrainerResourceConfigured(key) {
  return Boolean(isApiConfigured() && PATHS[key]);
}

function buildQuery(params = {}) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
  );
  if (!entries.length) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

export const trainerDashboardService = {
  async getSummary() {
    if (!isTrainerResourceConfigured('dashboard')) {
      throw pendingContractError('Trainer Dashboard');
    }
    return apiClient.get(PATHS.dashboard);
  },
};

export const trainerAssociateService = {
  async list(params = {}) {
    if (!isTrainerResourceConfigured('associates')) {
      throw pendingContractError('Assigned Associates');
    }
    return apiClient.get(`${PATHS.associates}${buildQuery(params)}`);
  },
};

export const interviewService = {
  async list(params = {}) {
    if (!isTrainerResourceConfigured('interviews')) {
      throw pendingContractError('Mock Interviews');
    }
    return apiClient.get(`${PATHS.interviews}${buildQuery(params)}`);
  },
  async schedule(payload) {
    if (!isTrainerResourceConfigured('interviews')) {
      throw pendingContractError('Schedule Mock Interview');
    }
    return apiClient.post(PATHS.interviews, payload);
  },
  async update(id, payload) {
    if (!isTrainerResourceConfigured('interviews')) {
      throw pendingContractError('Update Mock Interview');
    }
    return apiClient.put(`${PATHS.interviews}/${id}`, payload);
  },
  async cancel(id) {
    if (!isTrainerResourceConfigured('interviews')) {
      throw pendingContractError('Cancel Mock Interview');
    }
    return apiClient.patch(`${PATHS.interviews}/${id}/cancel`, {});
  },
};

export const evaluationService = {
  async listPending() {
    if (!isTrainerResourceConfigured('evaluations')) {
      throw pendingContractError('Pending Evaluations');
    }
    return apiClient.get(PATHS.evaluations);
  },
  async submit(interviewId, payload) {
    if (!isTrainerResourceConfigured('evaluations')) {
      throw pendingContractError('Submit Interview Evaluation');
    }
    return apiClient.post(`${PATHS.evaluations}/${interviewId}`, payload);
  },
};

export const interviewHistoryService = {
  async list(params = {}) {
    if (!isTrainerResourceConfigured('history')) {
      throw pendingContractError('Interview History');
    }
    return apiClient.get(`${PATHS.history}${buildQuery(params)}`);
  },
};

export const associateReadinessService = {
  async getReport() {
    if (!isTrainerResourceConfigured('associateReadiness')) {
      throw pendingContractError('Deployment Readiness Report');
    }
    return apiClient.get(PATHS.associateReadiness);
  },
};
