import { Card, StatusBadge } from '../common';
import { CircularScore } from './CircularScore';
import './dashboard.css';

function getScoreVariant(status) {
  if (status === 'READY') return 'success';
  if (status === 'NEEDS_IMPROVEMENT') return 'warning';
  return 'primary';
}

/**
 * Displays backend-supplied readiness summary values.
 * Does not compute readinessScore or status on the client.
 */
export function ReadinessStatusCard({
  title = 'Deployment Readiness',
  subtitle,
  status = 'INCOMPLETE',
  readinessScore = 0,
  assessmentScore = null,
  interviewScore = null,
  passMark = null,
}) {
  const formatScore = (value) => (value === null || value === undefined ? '—' : `${value}%`);

  return (
    <Card
      title={title}
      subtitle={subtitle}
      headerAction={<StatusBadge status={status} />}
    >
      <div className="readiness-card-body">
        <CircularScore
          score={readinessScore}
          label="Readiness"
          variant={getScoreVariant(status)}
        />
        <div className="readiness-card-details">
          <div className="readiness-metrics">
            <div>
              <div className="readiness-metric-label">Assessment Score</div>
              <div className="readiness-metric-value">{formatScore(assessmentScore)}</div>
            </div>
            <div>
              <div className="readiness-metric-label">Interview Score</div>
              <div className="readiness-metric-value">{formatScore(interviewScore)}</div>
            </div>
            <div>
              <div className="readiness-metric-label">Account Pass Mark</div>
              <div className="readiness-metric-value">{formatScore(passMark)}</div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
