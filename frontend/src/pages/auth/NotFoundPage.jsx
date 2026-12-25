import { FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardRouteForRole } from '../../utils/authHelpers';
import { ROUTES } from '../../utils/constants';

export function NotFoundPage() {
  const { isAuthenticated, role } = useAuth();
  const dashboardRoute = isAuthenticated ? getDashboardRouteForRole(role) : null;

  return (
    <main className="auth-page">
      <div style={{ width: '100%', maxWidth: '520px' }}>
        <EmptyState
          icon={<FileQuestion size={22} />}
          title="Page Not Found"
          description="The page you requested does not exist or has been moved."
          action={
            <Link to={dashboardRoute || ROUTES.LOGIN} className="btn btn--primary">
              {dashboardRoute ? 'Return to Dashboard' : 'Go to Sign In'}
            </Link>
          }
        />
      </div>
    </main>
  );
}
