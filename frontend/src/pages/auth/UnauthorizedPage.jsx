import { ShieldAlert } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardRouteForRole } from '../../utils/authHelpers';
import { ROUTES } from '../../utils/constants';

export function UnauthorizedPage() {
  const { isAuthenticated, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const reason = location.state?.reason;
  const dashboardRoute = getDashboardRouteForRole(role);

  const description =
    reason === 'UNSUPPORTED_ROLE'
      ? 'Your account role is not recognized by this portal. Please contact an administrator.'
      : 'You do not have permission to access this workspace with your current role.';

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <main className="auth-page">
      <div style={{ width: '100%', maxWidth: '520px' }}>
        <EmptyState
          icon={<ShieldAlert size={22} />}
          title="Access Denied"
          description={description}
          action={
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', justifyContent: 'center' }}>
              {isAuthenticated && dashboardRoute && (
                <Link to={dashboardRoute} className="btn btn--primary">
                  Go to My Dashboard
                </Link>
              )}
              {isAuthenticated ? (
                <Button variant="outline" onClick={handleLogout}>
                  Sign Out
                </Button>
              ) : (
                <Link to={ROUTES.LOGIN} className="btn btn--primary">
                  Return to Sign In
                </Link>
              )}
            </div>
          }
        />
      </div>
    </main>
  );
}
