const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const AUTH_MODE = (import.meta.env.VITE_AUTH_MODE || '').toLowerCase();

// Optional hooks registered by AuthContext (kept in memory; never logged).
let tokenGetter = () => null;
let unauthorizedHandler = null;

export function setAuthTokenGetter(getter) {
  tokenGetter = typeof getter === 'function' ? getter : () => null;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function getAuthMode() {
  return AUTH_MODE === 'cookie' ? 'cookie' : AUTH_MODE === 'bearer' ? 'bearer' : 'unconfigured';
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = null, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

async function parseResponseBody(response) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  const text = await response.text();
  return text || null;
}

/**
 * Returns safe, user-facing messages without exposing sensitive server internals.
 */
function getSafeErrorMessage(status) {
  if (status === 400) return 'Please check your input and try again.';
  if (status === 401) return 'Your email or password is incorrect, or your session has expired.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource was not found.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'A server error occurred. Please try again later.';
  return 'An unexpected error occurred. Please try again.';
}

/**
 * Centralized REST API client using native fetch.
 * Does not hardcode backend endpoints, credentials, or secrets.
 */
export async function apiRequest(path, options = {}) {
  const { skipAuthRefreshNotice = false, ...fetchInit } = options;

  if (!API_BASE_URL) {
    throw new ApiError(
      'Backend API URL is not configured yet. Set VITE_API_BASE_URL in your local .env file.',
      { status: 0, code: 'API_NOT_CONFIGURED' }
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const token = tokenGetter();

  const headers = {
    Accept: 'application/json',
    ...(fetchInit.headers || {}),
  };

  if (fetchInit.body !== undefined && !(fetchInit.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  // Only attach bearer token when auth mode supports it and a token exists in memory.
  if (token && getAuthMode() !== 'cookie' && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const fetchOptions = {
    ...fetchInit,
    headers,
    // Include cookies only when the backend team confirms cookie-based auth.
    credentials: getAuthMode() === 'cookie' ? 'include' : fetchInit.credentials,
    body:
      fetchInit.body !== undefined && !(fetchInit.body instanceof FormData)
        ? JSON.stringify(fetchInit.body)
        : fetchInit.body,
  };

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch {
    throw new ApiError('Unable to reach the server. Please check your connection and try again.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRefreshNotice && unauthorizedHandler) {
      unauthorizedHandler();
    }

    // Only surface short, explicit non-sensitive message strings for 4xx client errors.
    const serverMessage =
      response.status < 500 && data && typeof data === 'object' && typeof data.message === 'string'
        ? data.message
        : null;

    throw new ApiError(serverMessage || getSafeErrorMessage(response.status), {
      status: response.status,
      data: null,
    });
  }

  return data;
}

export const apiClient = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
