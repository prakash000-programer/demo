import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MessageSquareCheck, RefreshCw, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Button, LoadingIndicator } from '../../components/common';
import { ActivityList, ChartContainer, StatCard } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { useAuth } from '../../hooks/useAuth';
import { isTrainerResourceConfigured, trainerDashboardService } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

function fmt(val) {
  return val === null || val === undefined ? '—' : val;
}

export function TrainerDashboardPage() {
  const { user } = useAuth();
  const isConfigured = isTrainerResourceConfigured('dashboard');

  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!isConfigured) {
      setSummary(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await trainerDashboardService.getSummary();
      setSummary(response);
    } catch (err) {
      setError(err.message || 'Unable to load trainer dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="section-stack">
      <PageHeader
        title="Trainer Dashboard"
        description="Manage assigned associates, mock interviews, and pending evaluations."
        breadcrumbs={[{ label: 'Trainer' }, { label: 'Dashboard' }]}
        actions={
          isConfigured && (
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

      <section className="admin-welcome-banner" aria-label="Welcome summary">
        <div>
          <h2 className="admin-welcome-title">
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </h2>
          <div className="admin-welcome-meta">
            Trainer Workspace &mdash; Mock Interviews &amp; Performance Evaluations
          </div>
        </div>
        <div className="admin-quick-actions">
          <Link to={ROUTES.TRAINER.INTERVIEWS} className="btn btn--primary btn--sm">
            <Calendar size={14} aria-hidden="true" />
            <span>Schedule Interview</span>
          </Link>
          <Link to={ROUTES.TRAINER.EVALUATIONS} className="btn btn--outline btn--sm">
            <MessageSquareCheck size={14} aria-hidden="true" />
            <span>Pending Evaluations</span>
          </Link>
        </div>
      </section>

      {!isConfigured && (
        <Alert variant="info" title="Trainer dashboard API pending">
          Configure <code>VITE_TRAINER_DASHBOARD_PATH</code> in <code>.env</code> once
          the backend contract is provided. No fabricated metrics are displayed.
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="Could not load dashboard" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading trainer dashboard..." fullArea />
      ) : (
        <>
          <section className="card-grid" aria-label="Trainer key metrics">
            <StatCard
              label="Assigned Associates"
              value={fmt(summary?.assignedAssociatesCount)}
              subtitle="Authorized assignments"
              icon={<Users size={18} />}
            />
            <StatCard
              label="Upcoming Interviews"
              value={fmt(summary?.upcomingInterviewsCount)}
              subtitle="Scheduled sessions"
              icon={<Calendar size={18} />}
            />
            <StatCard
              label="Completed Interviews"
              value={fmt(summary?.completedInterviewsCount)}
              subtitle="Finished sessions"
              icon={<CheckCircle2 size={18} />}
            />
            <StatCard
              label="Pending Evaluations"
              value={fmt(summary?.pendingEvaluationsCount)}
              subtitle="Awaiting feedback"
              icon={<MessageSquareCheck size={18} />}
            />
          </section>

          <section className="card-grid--2">
            <ChartContainer
              title="Associate Performance Overview"
              subtitle="Interview and readiness trends for assigned associates"
              emptyTitle="Performance overview unavailable"
              emptyDescription="Connect the backend trainer analytics endpoint to populate this chart."
            />
            <ActivityList
              title="Recent Interview Activity"
              subtitle="Latest scheduled and evaluated mock interviews"
              items={summary?.recentActivity || []}
              emptyTitle="No recent interview activity"
              emptyDescription="Interview events will appear here once returned by the backend."
            />
          </section>
        </>
      )}
    </div>
  );
}
