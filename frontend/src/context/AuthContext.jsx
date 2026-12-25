import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  authService,
  isAuthOperationConfigured,
  setAuthTokenGetter,
  setUnauthorizedHandler,
} from '../services';

export const AuthContext = createContext(null);

function extractUser(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.user && typeof payload.user === 'object') return payload.user;
  if (payload.id && payload.role) return payload;
  return null;
}

/**
 * Centralized frontend authentication state.
 *
 * Security notes:
 * - No fake login success, no hardcoded user/role, no password storage.
 * - Any bearer token returned by the backend is held in memory only
 *   (never persisted to localStorage and never logged).
 * - Session restoration runs only when VITE_API_BASE_URL and VITE_AUTH_ME_PATH
 *   are configured.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [token, setToken] = useState(null);
  const [isInitializing, setIsInitializing] = useState(() =>
    isAuthOperationConfigured('me')
  );
  const [authError, setAuthError] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const isAuthenticatedRef = useRef(false);
  isAuthenticatedRef.current = Boolean(user);

  const clearSession = useCallback(() => {
    setUser(null);
    setRole(null);
    setToken(null);
    setIsPreviewMode(false);
  }, []);

  /**
   * Local UI preview helper so teammates can inspect role layouts before the
   * backend authentication API is connected. Never sets a token or contacts a server.
   */
  const enterPreviewMode = useCallback((previewRole) => {
    setAuthError(null);
    setSessionExpired(false);
    setToken(null);
    setUser({
      id: 'preview-local',
      name: `${previewRole.charAt(0)}${previewRole.slice(1).toLowerCase()} Preview`,
      email: 'ui-preview@local',
      role: previewRole,
    });
    setRole(previewRole);
    setIsPreviewMode(true);
  }, []);

  useEffect(() => {
    setAuthTokenGetter(() => token);
  }, [token]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (isAuthenticatedRef.current) {
        clearSession();
        setSessionExpired(true);
        setAuthError('Your session has expired. Please sign in again.');
      }
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Restore active session on app load if the backend contract exposes a current-user endpoint.
  useEffect(() => {
    if (!isAuthOperationConfigured('me')) {
      setIsInitializing(false);
      return undefined;
    }

    let isMounted = true;

    async function restoreSession() {
      try {
        const response = await authService.getCurrentUser();
        const restoredUser = extractUser(response);
        if (isMounted && restoredUser) {
          setUser(restoredUser);
          setRole(restoredUser.role ?? null);
        }
      } catch {
        if (isMounted) {
          clearSession();
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    }

    restoreSession();
    return () => {
      isMounted = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      setAuthError(null);
      setSessionExpired(false);

      try {
        const response = await authService.login(credentials);
        const authenticatedUser = extractUser(response);

        if (!authenticatedUser) {
          throw new Error('Sign-in succeeded, but the server did not return valid user details.');
        }

        setUser(authenticatedUser);
        setRole(authenticatedUser.role ?? null);
        setToken(typeof response?.token === 'string' ? response.token : null);
        return authenticatedUser;
      } catch (error) {
        clearSession();
        setAuthError(error?.message || 'Unable to sign in. Please try again.');
        throw error;
      }
    },
    [clearSession]
  );

  const logout = useCallback(async () => {
    setAuthError(null);
    setSessionExpired(false);
    try {
      await authService.logout();
    } catch {
      // Clear local authentication state regardless of logout endpoint errors.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const value = useMemo(
    () => ({
      user,
      role,
      isAuthenticated: Boolean(user),
      isPreviewMode,
      isInitializing,
      authError,
      sessionExpired,
      login,
      logout,
      enterPreviewMode,
      clearAuthError,
      clearSessionExpired,
    }),
    [
      user,
      role,
      isPreviewMode,
      isInitializing,
      authError,
      sessionExpired,
      login,
      logout,
      enterPreviewMode,
      clearAuthError,
      clearSessionExpired,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
