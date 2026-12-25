import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  RefreshCw,
  Target,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, Card, LoadingIndicator } from '../../components/common';
import { ProgressBar, ReadinessStatusCard, StatCard } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { useAuth } from '../../hooks/useAuth';
import {
  associateDashboardService,
  isAssociateResourceConfigured,
} from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/associate/associate.css';

function fmt(val, suffix = '') {
  return val === null || val === undefined ? '—' : `${val}${suffix}`;
}

export function AssociateDashboardPage() {
  const { user } = useAuth();
  const isConfigured = isAssociateResourceConfigured('dashboard');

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
      const response = await associateDashboardService.getSummary();
      setSummary(response);
    } catch (err) {
      setError(err.message || 'Unable to load associate dashboard.');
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
        title="Associate Dashboard"
        description="Track your account readiness, technical skills, assessments, and learning progress."
        breadcrumbs={[{ label: 'Associate' }, { label: 'Dashboard' }]}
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

      {/* Welcome Banner */}
      <section className="associate-welcome-banner" aria-label="Welcome summary">
        <div>
          <h2 className="associate-welcome-title">
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </h2>
          <div className="associate-welcome-meta">
            <span>
              Assigned Account: <strong>{summary?.accountName || 'Pending assignment'}</strong>
            </span>
            {summary?.profileCompletionPercent != null && (
              <Badge variant="info">
                Profile {summary.profileCompletionPercent}% complete
              </Badge>
            )}
          </div>
        </div>
        <div className="associate-quick-links">
          <Link to={ROUTES.ASSOCIATE.SKILLS} className="btn btn--primary btn--sm">
            <Wrench size={14} aria-hidden="true" />
            <span>My Skills</span>
          </Link>
          <Link to={ROUTES.ASSOCIATE.SKILL_GAPS} className="btn btn--outline btn--sm">
            <Target size={14} aria-hidden="true" />
            <span>Skill Gaps</span>
          </Link>
          <Link to={ROUTES.ASSOCIATE.PROFILE} className="btn btn--outline btn--sm">
            <span>My Profile</span>
          </Link>
        </div>
      </section>

      {!isConfigured && (
        <Alert variant="info" title="Associate dashboard API pending">
          Configure <code>VITE_ASSOCIATE_DASHBOARD_PATH</code> in <code>.env</code> once
          the backend contract is provided. No fabricated metrics or scores are shown.
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="Could not load dashboard" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading your dashboard..." fullArea />
      ) : (
        <>
          {/* Overview Cards */}
          <section className="card-grid" aria-label="Preparation metrics">
            <StatCard
              label="Readiness Score"
              value={fmt(summary?.readinessScore, '%')}
              subtitle="Authoritative backend score"
              icon={<Award size={18} />}
            />
            <StatCard
              label="Assessment Performance"
              value={fmt(summary?.latestAssessmentScore, '%')}
              subtitle="Latest evaluated assessment"
              icon={<ClipboardCheck size={18} />}
            />
            <StatCard
              label="Skills Assessed"
              value={fmt(summary?.skillsAssessedCount)}
              subtitle="Required account skills"
              icon={<Wrench size={18} />}
            />
            <StatCard
              label="Skills Needing Improvement"
              value={fmt(summary?.skillsNeedingImprovementCount)}
              subtitle="Below required proficiency"
              icon={<AlertTriangle size={18} />}
            />
            <StatCard
              label="Learning Completed"
              value={fmt(summary?.learningCompletedCount)}
              subtitle="Completed recommendations"
              icon={<BookOpen size={18} />}
            />
            <StatCard
              label="Pending Mock Interviews"
              value={fmt(summary?.pendingMockInterviewsCount)}
              subtitle="Upcoming trainer sessions"
              icon={<Calendar size={18} />}
            />
          </section>

          {/* Readiness Summary */}
          <ReadinessStatusCard
            title="Deployment Readiness Summary"
            subtitle="Official readiness status calculated by the backend"
            status={summary?.readinessStatus || 'INCOMPLETE'}
            readinessScore={summary?.readinessScore ?? 0}
            assessmentScore={summary?.assessmentScore ?? null}
            interviewScore={summary?.interviewScore ?? null}
            passMark={summary?.passMark ?? null}
          />

          {/* Previews */}
          <section className="card-grid--2" aria-label="Skill and learning previews">
            <Card
              title="Skill Overview"
              subtitle="Summary against assigned client account requirements"
              headerAction={
                <Link to={ROUTES.ASSOCIATE.SKILL_GAPS} className="btn btn--ghost btn--sm">
                  View Gaps
                </Link>
              }
            >
              <div className="admin-detail-grid">
                <div>
                  <div className="profile-field-label">Required Skills</div>
                  <div className="profile-field-value">{fmt(summary?.totalRequiredSkills)}</div>
                </div>
                <div>
                  <div className="profile-field-label">Meeting Requirement</div>
                  <div className="profile-field-value">{fmt(summary?.skillsMetCount)}</div>
                </div>
                <div>
                  <div className="profile-field-label">Below Requirement</div>
                  <div className="profile-field-value">
                    {fmt(summary?.skillsNeedingImprovementCount)}
                  </div>
                </div>
                <div>
                  <div className="profile-field-label">Critical Unmet</div>
                  <div className="profile-field-value">
                    {fmt(summary?.criticalSkillsUnmetCount)}
                  </div>
                </div>
              </div>
            </Card>

            <Card
              title="Learning Progress"
              subtitle="Completed, in-progress, and pending recommendations"
              headerAction={
                <Link to={ROUTES.ASSOCIATE.LEARNING} className="btn btn--ghost btn--sm">
                  Open Learning
                </Link>
              }
            >
              <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
                {summary?.learningProgressPercent != null ? (
                  <ProgressBar
                    label="Overall Learning Progress"
                    value={summary.learningProgressPercent}
                    variant="primary"
                  />
                ) : (
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                    Overall progress will appear once the backend provides learning tracking data.
                  </p>
                )}
                <div className="admin-detail-grid">
                  <div>
                    <div className="profile-field-label">In Progress</div>
                    <div className="profile-field-value">{fmt(summary?.learningInProgressCount)}</div>
                  </div>
                  <div>
                    <div className="profile-field-label">Pending</div>
                    <div className="profile-field-value">{fmt(summary?.learningPendingCount)}</div>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          <section className="card-grid--2" aria-label="Assessment and interview previews">
            <Card
              title="Assessment Overview"
              subtitle="Completed, pending, and latest assessment status"
              headerAction={
                <Link to={ROUTES.ASSOCIATE.ASSESSMENTS} className="btn btn--ghost btn--sm">
                  View Assessments
                </Link>
              }
            >
              <div className="admin-detail-grid">
                <div>
                  <div className="profile-field-label">Completed</div>
                  <div className="profile-field-value">{fmt(summary?.assessmentsCompletedCount)}</div>
                </div>
                <div>
                  <div className="profile-field-label">Pending</div>
                  <div className="profile-field-value">{fmt(summary?.assessmentsPendingCount)}</div>
                </div>
              </div>
            </Card>

            <Card
              title="Mock Interviews"
              subtitle="Scheduled by your assigned trainer"
            >
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                {summary?.nextInterviewAt
                  ? `Next scheduled interview: ${summary.nextInterviewAt}`
                  : 'No upcoming mock interview data returned yet.'}
              </p>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
