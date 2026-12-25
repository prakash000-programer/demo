import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  RefreshCw,
  UserCog,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Button, LoadingIndicator } from '../../components/common';
import { ActivityList, ChartContainer, StatCard } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { useAuth } from '../../hooks/useAuth';
import { dashboardService, isAdminResourceConfigured } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

function formatToday() {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

function formatMetric(value) {
  return value === null || value === undefined ? '—' : value;
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const isSummaryConfigured = isAdminResourceConfigured('dashboardSummary');
  const isActivityConfigured = isAdminResourceConfigured('dashboardActivity');

  const loadDashboard = useCallback(async () => {
    if (!isSummaryConfigured && !isActivityConfigured) {
      setSummary(null);
      setActivities([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [summaryRes, activityRes] = await Promise.allSettled([
        isSummaryConfigured ? dashboardService.getSummary() : Promise.resolve(null),
        isActivityConfigured ? dashboardService.getRecentActivity() : Promise.resolve([]),
      ]);

      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value);
      if (activityRes.status === 'fulfilled') {
        const list = Array.isArray(activityRes.value)
          ? activityRes.value
          : activityRes.value?.items || [];
        setActivities(list);
      }

      if (summaryRes.status === 'rejected' || activityRes.status === 'rejected') {
        setError('Some dashboard data could not be loaded from the backend API.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isSummaryConfigured, isActivityConfigured]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="section-stack">
      <PageHeader
        title="Admin Dashboard"
        description="Monitor client accounts, associates, trainers, assessments, and deployment readiness."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Dashboard' }]}
        actions={
          (isSummaryConfigured || isActivityConfigured) && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              onClick={loadDashboard}
              disabled={isLoading}
            >
              Refresh
            </Button>
          )
        }
      />

      {/* Welcome Banner */}
      <section className="admin-welcome-banner" aria-label="Welcome summary">
        <div>
          <h2 className="admin-welcome-title">
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </h2>
          <div className="admin-welcome-meta">{formatToday()}</div>
        </div>
        <div className="admin-quick-actions">
          <Link to={ROUTES.ADMIN.ACCOUNTS} className="btn btn--primary btn--sm">
            <Plus size={14} aria-hidden="true" />
            <span>Manage Accounts</span>
          </Link>
          <Link to={ROUTES.ADMIN.READINESS} className="btn btn--outline btn--sm">
            <Activity size={14} aria-hidden="true" />
            <span>Readiness Monitor</span>
          </Link>
        </div>
      </section>

      {!isSummaryConfigured && !isActivityConfigured && (
        <Alert variant="info" title="Backend dashboard API pending">
          Live counts, analytics, and activity items will populate once{' '}
          <code>VITE_ADMIN_DASHBOARD_PATH</code> and <code>VITE_ADMIN_ACTIVITY_PATH</code>{' '}
          are configured. No fabricated production metrics are displayed.
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="Dashboard loading issue" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading dashboard metrics..." fullArea />
      ) : (
        <>
          {/* Statistics Cards */}
          <section aria-label="Key metrics" className="admin-stats-grid">
            <StatCard
              label="Total Client Accounts"
              value={formatMetric(summary?.totalAccounts)}
              subtitle="From backend summary API"
              icon={<Building2 size={18} />}
            />
            <StatCard
              label="Total Associates"
              value={formatMetric(summary?.totalAssociates)}
              subtitle="From backend summary API"
              icon={<Users size={18} />}
            />
            <StatCard
              label="Total Trainers"
              value={formatMetric(summary?.totalTrainers)}
              subtitle="From backend summary API"
              icon={<UserCog size={18} />}
            />
            <StatCard
              label="Total Assessments"
              value={formatMetric(summary?.totalAssessments)}
              subtitle="From backend summary API"
              icon={<ClipboardCheck size={18} />}
            />
            <StatCard
              label="Ready for Deployment"
              value={formatMetric(summary?.readyAssociates)}
              subtitle="Status: READY"
              icon={<CheckCircle2 size={18} />}
            />
            <StatCard
              label="Needs Improvement"
              value={formatMetric(summary?.needsImprovementAssociates)}
              subtitle="Status: NEEDS_IMPROVEMENT"
              icon={<AlertTriangle size={18} />}
            />
          </section>

          {/* Analytics Section */}
          <section aria-label="Analytics overview" className="card-grid--2">
            <ChartContainer
              title="Associate Readiness Distribution"
              subtitle="Breakdown of READY, NEEDS_IMPROVEMENT, and INCOMPLETE statuses"
              emptyTitle="Readiness distribution unavailable"
              emptyDescription="Connect the backend readiness summary endpoint to render distribution visuals."
            />
            <ChartContainer
              title="Assessment Performance Overview"
              subtitle="Aggregate score bands across completed assessments"
              emptyTitle="Assessment metrics unavailable"
              emptyDescription="Connect the backend assessment analytics endpoint to view performance trends."
            />
          </section>

          <section aria-label="Account distribution and activity" className="card-grid--2">
            <ChartContainer
              title="Account-wise Associate Distribution"
              subtitle="Associates assigned per active client account"
              emptyTitle="Account distribution unavailable"
              emptyDescription="Connect the backend client account summary endpoint to populate this view."
            />
            <ActivityList
              title="Recent Platform Activity"
              subtitle="Registrations, account updates, assessments, evaluations, and status changes"
              items={activities}
              emptyTitle="No activity loaded"
              emptyDescription={
                isActivityConfigured
                  ? 'No recent platform events were returned by the API.'
                  : 'Connect VITE_ADMIN_ACTIVITY_PATH to display real platform activity.'
              }
            />
          </section>
        </>
      )}
    </div>
  );
}
