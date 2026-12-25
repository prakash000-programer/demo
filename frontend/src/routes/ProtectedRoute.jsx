import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingIndicator } from '../components/common';
import { useAuth } from '../hooks/useAuth';
import { isSupportedRole } from '../utils/authHelpers';
import { ROUTES } from '../utils/constants';

/**
 * Centralized role-based route guard.
 *
 * NOTE: Frontend route guards improve UX only; the backend must independently
 * enforce authentication and role authorization on every API endpoint.
 */
export function ProtectedRoute({ allowedRoles = [] }) {
  const { isAuthenticated, role, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <main className="auth-page">
        <LoadingIndicator label="Verifying your session..." />
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (!isSupportedRole(role)) {
    return (
      <Navigate
        to={ROUTES.UNAUTHORIZED}
        replace
        state={{ reason: 'UNSUPPORTED_ROLE' }}
      />
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      <Navigate
        to={ROUTES.UNAUTHORIZED}
        replace
        state={{ reason: 'ROLE_FORBIDDEN' }}
      />
    );
  }

  return <Outlet />;
}
