/**
 * Authentication service integration layer.
 *
 * PENDING BACKEND CONTRACT:
 * Endpoint paths are read from environment variables so no unconfirmed backend
 * routes are invented here. Once the backend team shares the specification,
 * configure VITE_API_BASE_URL, VITE_AUTH_MODE, and VITE_AUTH_*_PATH in .env.
 *
 * This module intentionally does NOT simulate successful login, hardcode roles,
 * log credentials/tokens, or store passwords.
 */
import { apiClient, ApiError, isApiConfigured } from './apiClient';

const AUTH_PATHS = Object.freeze({
  login: (import.meta.env.VITE_AUTH_LOGIN_PATH || '').trim(),
  logout: (import.meta.env.VITE_AUTH_LOGOUT_PATH || '').trim(),
  me: (import.meta.env.VITE_AUTH_ME_PATH || '').trim(),
  refresh: (import.meta.env.VITE_AUTH_REFRESH_PATH || '').trim(),
});

function pendingContractError(operation) {
  return new ApiError(
    `Authentication "${operation}" endpoint is not configured yet. Please connect the backend API contract.`,
    { status: 501, code: 'AUTH_CONTRACT_PENDING' }
  );
}

export function isAuthOperationConfigured(operation) {
  return Boolean(isApiConfigured() && AUTH_PATHS[operation]);
}

export const authService = {
  async login({ email, password }) {
    if (!isAuthOperationConfigured('login')) {
      throw pendingContractError('login');
    }
    return apiClient.post(
      AUTH_PATHS.login,
      { email, password },
      { skipAuthRefreshNotice: true }
    );
  },

  async getCurrentUser() {
    if (!isAuthOperationConfigured('me')) {
      throw pendingContractError('getCurrentUser');
    }
    return apiClient.get(AUTH_PATHS.me, { skipAuthRefreshNotice: true });
  },

  async logout() {
    if (!isAuthOperationConfigured('logout')) {
      return null;
    }
    return apiClient.post(AUTH_PATHS.logout, undefined, {
      skipAuthRefreshNotice: true,
    });
  },

  async refreshSession() {
    if (!isAuthOperationConfigured('refresh')) {
      throw pendingContractError('refresh');
    }
    return apiClient.post(AUTH_PATHS.refresh, undefined, {
      skipAuthRefreshNotice: true,
    });
  },
};
