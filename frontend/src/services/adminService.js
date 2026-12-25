/**
 * Admin REST API integration layer.
 *
 * PENDING BACKEND CONTRACT:
 * No endpoint URLs, HTTP methods, or response schemas are invented here.
 * Configure VITE_API_BASE_URL and the corresponding VITE_ADMIN_* paths in `.env`
 * once the backend team publishes the API specification.
 */
import { apiClient, ApiError, isApiConfigured } from './apiClient';

const PATHS = Object.freeze({
  dashboardSummary: (import.meta.env.VITE_ADMIN_DASHBOARD_PATH || '').trim(),
  dashboardActivity: (import.meta.env.VITE_ADMIN_ACTIVITY_PATH || '').trim(),
  accounts: (import.meta.env.VITE_ADMIN_ACCOUNTS_PATH || '').trim(),
  associates: (import.meta.env.VITE_ADMIN_ASSOCIATES_PATH || '').trim(),
  trainers: (import.meta.env.VITE_ADMIN_TRAINERS_PATH || '').trim(),
  assessments: (import.meta.env.VITE_ADMIN_ASSESSMENTS_PATH || '').trim(),
  readiness: (import.meta.env.VITE_ADMIN_READINESS_PATH || '').trim(),
});

function pendingContractError(resource) {
  return new ApiError(
    `Backend API endpoint for "${resource}" is not configured yet. Connect the backend contract in .env to load live data.`,
    { status: 501, code: 'API_CONTRACT_PENDING' }
  );
}

export function isAdminResourceConfigured(key) {
  return Boolean(isApiConfigured() && PATHS[key]);
}

function buildQuery(params = {}) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
  );
  if (!entries.length) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

export const dashboardService = {
  async getSummary() {
    if (!isAdminResourceConfigured('dashboardSummary')) {
      throw pendingContractError('Admin Dashboard Summary');
    }
    return apiClient.get(PATHS.dashboardSummary);
  },
  async getRecentActivity() {
    if (!isAdminResourceConfigured('dashboardActivity')) {
      throw pendingContractError('Recent Activity');
    }
    return apiClient.get(PATHS.dashboardActivity);
  },
};

export const accountService = {
  async list(params = {}) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Client Accounts');
    }
    return apiClient.get(`${PATHS.accounts}${buildQuery(params)}`);
  },
  async getById(id) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Client Account Details');
    }
    return apiClient.get(`${PATHS.accounts}/${id}`);
  },
  async create(payload) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Create Client Account');
    }
    return apiClient.post(PATHS.accounts, payload);
  },
  async update(id, payload) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Update Client Account');
    }
    return apiClient.put(`${PATHS.accounts}/${id}`, payload);
  },
  async updateStatus(id, status) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Update Account Status');
    }
    return apiClient.patch(`${PATHS.accounts}/${id}/status`, { status });
  },
  async getSkills(accountId) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Account Skill Requirements');
    }
    return apiClient.get(`${PATHS.accounts}/${accountId}/skills`);
  },
  async saveSkills(accountId, skills) {
    if (!isAdminResourceConfigured('accounts')) {
      throw pendingContractError('Save Account Skill Requirements');
    }
    return apiClient.put(`${PATHS.accounts}/${accountId}/skills`, { skills });
  },
};

export const adminAssociateService = {
  async list(params = {}) {
    if (!isAdminResourceConfigured('associates')) {
      throw pendingContractError('Associates');
    }
    return apiClient.get(`${PATHS.associates}${buildQuery(params)}`);
  },
};

export const trainerService = {
  async list(params = {}) {
    if (!isAdminResourceConfigured('trainers')) {
      throw pendingContractError('Trainers');
    }
    return apiClient.get(`${PATHS.trainers}${buildQuery(params)}`);
  },
};

export const assessmentService = {
  async list(params = {}) {
    if (!isAdminResourceConfigured('assessments')) {
      throw pendingContractError('Assessments');
    }
    return apiClient.get(`${PATHS.assessments}${buildQuery(params)}`);
  },
};

export const readinessService = {
  async list(params = {}) {
    if (!isAdminResourceConfigured('readiness')) {
      throw pendingContractError('Readiness Monitoring');
    }
    return apiClient.get(`${PATHS.readiness}${buildQuery(params)}`);
  },
};
