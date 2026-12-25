import { useCallback, useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { SkillComparisonCard } from '../../components/associate/SkillComparisonCard';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingIndicator,
} from '../../components/common';
import { ProgressBar, ReadinessStatusCard } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { useAuth } from '../../hooks/useAuth';
import {
  associateReadinessService,
  isTrainerResourceConfigured,
} from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/associate/associate.css';

/**
 * Detailed deployment readiness report for the authenticated associate.
 * Print-friendly via browser print dialog (`window.print()`).
 * Displays authoritative backend-calculated readiness score & status.
 */
export function ReadinessReportPage() {
  const { user } = useAuth();
  const isConfigured = isTrainerResourceConfigured('associateReadiness');

  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadReport = useCallback(async () => {
    if (!isConfigured) {
      setReport(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await associateReadinessService.getReport();
      setReport(response);
    } catch (err) {
      setError(err.message || 'Unable to load deployment readiness report.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <div className="section-stack">
      <PageHeader
        title="Deployment Readiness Report"
        description="Authoritative summary of your assessment score, mock interview evaluation, skill gaps, and readiness status."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'Readiness Report' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            className="no-print"
            leftIcon={<Printer size={15} />}
            onClick={() => window.print()}
          >
            Print / Save PDF
          </Button>
        }
      />

      {!isConfigured && (
        <Alert variant="info" title="Readiness report API pending">
          Configure <code>VITE_ASSOCIATE_READINESS_PATH</code> in <code>.env</code> once
          the backend contract is provided. Readiness score and status are always
          calculated by the backend.
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading readiness report..." fullArea />
      ) : error ? (
        <ErrorState description={error} onRetry={loadReport} />
      ) : (
        <>
          {/* Profile & Account Summary */}
          <Card title="Associate & Client Account" subtitle="Report context">
            <div className="profile-grid">
              <div>
                <div className="profile-field-label">Associate Name</div>
                <div className="profile-field-value">
                  {report?.associateName || user?.name || '—'}
                </div>
              </div>
              <div>
                <div className="profile-field-label">Assigned Client Account</div>
                <div className="profile-field-value">
                  {report?.accountName || 'Unassigned'}
                </div>
              </div>
            </div>
          </Card>

          {/* Authoritative Readiness Status */}
          <ReadinessStatusCard
            title="Overall Deployment Readiness"
            subtitle="Formula: R = (Assessment Score × 0.70) + (Interview Score × 0.30) — calculated by backend"
            status={report?.readinessStatus || 'INCOMPLETE'}
            readinessScore={report?.readinessScore ?? 0}
            assessmentScore={report?.assessmentScore ?? null}
            interviewScore={report?.interviewScore ?? null}
            passMark={report?.passMark ?? null}
          />

          {/* Critical Gaps & Learning Progress */}
          <div className="card-grid--2">
            <Card title="Critical Skill Gaps" subtitle="Must be satisfied for READY status">
              {Array.isArray(report?.criticalGaps) && report.criticalGaps.length ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  {report.criticalGaps.map((skill) => (
                    <Badge key={skill} variant="danger">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                  {isConfigured
                    ? 'No critical skill gaps reported.'
                    : 'Critical skill gap status will appear when the readiness API is connected.'}
                </p>
              )}
            </Card>

            <Card title="Learning Progress Overview" subtitle="Completion summary">
              {report?.learningProgressPercent != null ? (
                <ProgressBar
                  label="Recommended Learning Completed"
                  value={report.learningProgressPercent}
                  variant={report.learningProgressPercent >= 100 ? 'success' : 'primary'}
                />
              ) : (
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                  Learning progress percentage will populate once returned by the backend.
                </p>
              )}
            </Card>
          </div>

          {/* Detailed Skill Comparisons */}
          <div>
            <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-3)' }}>
              Required Technical Skills Comparison
            </h2>
            {Array.isArray(report?.skills) && report.skills.length ? (
              <div className="card-grid--2">
                {report.skills.map((skill) => (
                  <SkillComparisonCard key={skill.id || skill.skillName} skill={skill} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No skill comparison data loaded"
                description="Skill proficiency comparisons will appear here once returned by the readiness report API."
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
