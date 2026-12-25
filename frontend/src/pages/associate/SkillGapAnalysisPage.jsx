import { useCallback, useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SkillComparisonCard } from '../../components/associate/SkillComparisonCard';
import {
  Alert,
  Card,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  SearchFilterBar,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import {
  associateSkillService,
  isAssociateResourceConfigured,
} from '../../services';
import { ROUTES } from '../../utils/constants';

const CRITICAL_OPTIONS = [
  { value: '', label: 'All Skills' },
  { value: 'true', label: 'Critical Only' },
];

/**
 * Displays backend-calculated skill gap analysis.
 * Does NOT calculate or override official gap interpretations on the client.
 */
export function SkillGapAnalysisPage() {
  const isConfigured = isAssociateResourceConfigured('skillGaps');

  const [gaps, setGaps] = useState([]);
  const [search, setSearch] = useState('');
  const [criticalFilter, setCriticalFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadGaps = useCallback(async () => {
    if (!isConfigured) {
      setGaps([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await associateSkillService.getSkillGaps();
      setGaps(Array.isArray(response) ? response : response?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load skill gap analysis.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    loadGaps();
  }, [loadGaps]);

  const filteredGaps = gaps.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.skillName?.toLowerCase().includes(search.trim().toLowerCase());
    const matchesCritical =
      criticalFilter !== 'true' || Boolean(item.isCritical);
    return matchesSearch && matchesCritical;
  });

  return (
    <div className="section-stack">
      <PageHeader
        title="Skill Gap Analysis"
        description="Backend-calculated comparison between your current proficiency and client account requirements."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'Skill Gap Analysis' },
        ]}
        actions={
          <Link to={ROUTES.ASSOCIATE.LEARNING} className="btn btn--outline btn--sm">
            <BookOpen size={14} aria-hidden="true" />
            <span>Learning Recommendations</span>
          </Link>
        }
      />

      {!isConfigured && (
        <Alert variant="info" title="Skill gap API pending">
          Configure <code>VITE_ASSOCIATE_SKILL_GAPS_PATH</code> in <code>.env</code> once
          the backend contract is provided. Official gap calculations and recommendations
          are owned by the backend.
        </Alert>
      )}

      <Card title="Gap Interpretation Reference" subtitle="Standard PrepDeploy rules">
        <div className="card-grid" style={{ fontSize: 'var(--font-size-xs)' }}>
          <div><strong>Gap &le; 0:</strong> Meets requirement</div>
          <div><strong>Gap = 1:</strong> Intermediate revision</div>
          <div><strong>Gap = 2:</strong> Structured practice</div>
          <div><strong>Gap &ge; 3:</strong> Beginner-to-advanced learning path</div>
        </div>
      </Card>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search skill name..."
        filters={[
          {
            key: 'critical',
            label: 'Priority',
            value: criticalFilter,
            options: CRITICAL_OPTIONS,
            onChange: setCriticalFilter,
          },
        ]}
        onReset={() => {
          setSearch('');
          setCriticalFilter('');
        }}
      />

      {isLoading ? (
        <LoadingIndicator label="Loading skill gap analysis..." fullArea />
      ) : error ? (
        <ErrorState description={error} onRetry={loadGaps} />
      ) : !filteredGaps.length ? (
        <EmptyState
          title={isConfigured ? 'No skill gaps match your filter' : 'No gap analysis loaded'}
          description={
            isConfigured
              ? 'Try clearing your search or priority filter.'
              : 'Connect the backend skill gap endpoint to view your personalized gap analysis.'
          }
        />
      ) : (
        <div className="card-grid--2">
          {filteredGaps.map((skill) => (
            <SkillComparisonCard key={skill.id || skill.skillName} skill={skill} />
          ))}
        </div>
      )}
    </div>
  );
}
