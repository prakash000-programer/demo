import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Layers } from 'lucide-react';
import { Alert, Card, EmptyState, ErrorState, LoadingIndicator } from '../../components/common';
import { ActivityList, ProgressBar, StatCard } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import {
  isLearningResourceConfigured,
  learningProgressService,
} from '../../services';
import { ROUTES } from '../../utils/constants';

function fmt(val) {
  return val === null || val === undefined ? '—' : val;
}

export function LearningProgressPage() {
  const isConfigured = isLearningResourceConfigured('learningProgress');

  const [progress, setProgress] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadProgress = useCallback(async () => {
    if (!isConfigured) {
      setProgress(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await learningProgressService.getProgress();
      setProgress(response);
    } catch (err) {
      setError(err.message || 'Unable to load learning progress.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  return (
    <div className="section-stack">
      <PageHeader
        title="Learning Progress"
        description="Track completion progress across recommended learning activities and skill paths."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'Learning Progress' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Learning progress API pending">
          Configure <code>VITE_LEARNING_PROGRESS_PATH</code> in <code>.env</code> once
          the backend contract is provided.
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading learning progress..." fullArea />
      ) : error ? (
        <ErrorState description={error} onRetry={loadProgress} />
      ) : (
        <>
          <div className="card-grid">
            <StatCard
              label="Total Activities"
              value={fmt(progress?.totalActivities)}
              icon={<BookOpen size={18} />}
            />
            <StatCard
              label="Completed"
              value={fmt(progress?.completedCount)}
              icon={<CheckCircle2 size={18} />}
            />
            <StatCard
              label="In Progress"
              value={fmt(progress?.inProgressCount)}
              icon={<Layers size={18} />}
            />
            <StatCard
              label="Pending"
              value={fmt(progress?.pendingCount)}
              icon={<Clock size={18} />}
            />
          </div>

          <div className="card-grid--2">
            <Card title="Skill-wise Progress" subtitle="Provided by backend">
              {Array.isArray(progress?.skillProgress) && progress.skillProgress.length ? (
                <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
                  {progress.skillProgress.map((item) => (
                    <ProgressBar
                      key={item.skillName}
                      label={item.skillName}
                      value={item.progressPercent ?? 0}
                      variant={(item.progressPercent ?? 0) >= 100 ? 'success' : 'primary'}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No skill progress data"
                  description="Skill-wise progress bars will populate once returned by the backend."
                />
              )}
            </Card>

            <ActivityList
              title="Recently Completed Resources"
              subtitle="Completed learning items"
              items={progress?.recentlyCompleted || []}
              emptyTitle="No completed items yet"
              emptyDescription="Resources you complete will appear here once tracked by the backend."
            />
          </div>
        </>
      )}
    </div>
  );
}
