/**
 * Associate REST API integration layer.
 *
 * PENDING BACKEND CONTRACT:
 * No endpoint paths or response schemas are invented here.
 * Configure VITE_API_BASE_URL and VITE_ASSOCIATE_* paths in `.env`
 * once the backend team publishes the API specification.
 */
import { apiClient, ApiError, isApiConfigured } from './apiClient';

const PATHS = Object.freeze({
  dashboard: (import.meta.env.VITE_ASSOCIATE_DASHBOARD_PATH || '').trim(),
  profile: (import.meta.env.VITE_ASSOCIATE_PROFILE_PATH || '').trim(),
  skills: (import.meta.env.VITE_ASSOCIATE_SKILLS_PATH || '').trim(),
  skillGaps: (import.meta.env.VITE_ASSOCIATE_SKILL_GAPS_PATH || '').trim(),
});

function pendingContractError(resource) {
  return new ApiError(
    `Backend API endpoint for "${resource}" is not configured yet. Connect the backend contract in .env to load live data.`,
    { status: 501, code: 'API_CONTRACT_PENDING' }
  );
}

export function isAssociateResourceConfigured(key) {
  return Boolean(isApiConfigured() && PATHS[key]);
}

export const associateDashboardService = {
  async getSummary() {
    if (!isAssociateResourceConfigured('dashboard')) {
      throw pendingContractError('Associate Dashboard');
    }
    return apiClient.get(PATHS.dashboard);
  },
};

export const associateProfileService = {
  async getProfile() {
    if (!isAssociateResourceConfigured('profile')) {
      throw pendingContractError('Associate Profile');
    }
    return apiClient.get(PATHS.profile);
  },
  async updateProfile(payload) {
    if (!isAssociateResourceConfigured('profile')) {
      throw pendingContractError('Update Associate Profile');
    }
    return apiClient.put(PATHS.profile, payload);
  },
};

export const associateSkillService = {
  async listSkills() {
    if (!isAssociateResourceConfigured('skills')) {
      throw pendingContractError('Associate Skills');
    }
    return apiClient.get(PATHS.skills);
  },
  async updateSelfProficiency(skillId, selfAssessedLevel) {
    if (!isAssociateResourceConfigured('skills')) {
      throw pendingContractError('Update Self-Assessed Proficiency');
    }
    return apiClient.patch(`${PATHS.skills}/${skillId}`, { selfAssessedLevel });
  },
  async getSkillGaps() {
    if (!isAssociateResourceConfigured('skillGaps')) {
      throw pendingContractError('Skill Gap Analysis');
    }
    return apiClient.get(PATHS.skillGaps);
  },
};
