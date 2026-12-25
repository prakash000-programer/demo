import { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  Modal,
  SearchFilterBar,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { LearningResourceCard } from '../../components/learning/LearningResourceCard';
import {
  isLearningResourceConfigured,
  learningRecommendationService,
} from '../../services';
import { ROUTES } from '../../utils/constants';

const DIFFICULTY_OPTIONS = [
  { value: '', label: 'All Difficulties' },
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

const RESOURCE_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'Documentation', label: 'Documentation' },
  { value: 'Videos', label: 'Videos' },
  { value: 'Tutorials', label: 'Tutorials' },
  { value: 'Articles', label: 'Articles' },
  { value: 'Practice exercises', label: 'Practice exercises' },
  { value: 'Coding challenges', label: 'Coding challenges' },
];

export function LearningRecommendationsPage() {
  const isConfigured = isLearningResourceConfigured('learningRecommendations');

  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedResource, setSelectedResource] = useState(null);

  const loadRecommendations = useCallback(async () => {
    if (!isConfigured) {
      setResources([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await learningRecommendationService.list({
        search: search.trim(),
        difficulty,
        type: resourceType,
      });
      setResources(Array.isArray(response) ? response : response?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load learning recommendations.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, difficulty, resourceType]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const sortedResources = [...resources].sort((a, b) => {
    if (sortBy === 'skill') return (a.skillName || '').localeCompare(b.skillName || '');
    return (a.title || '').localeCompare(b.title || '');
  });

  return (
    <div className="section-stack">
      <PageHeader
        title="Learning Recommendations"
        description="Personalized, rule-based learning resources and skill paths driven by your skill gaps and assessment results."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'Learning Recommendations' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Learning recommendations API pending">
          Configure <code>VITE_LEARNING_RECOMMENDATIONS_PATH</code> in <code>.env</code>{' '}
          once the backend contract is provided. External resource links are never
          invented on the frontend.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search topic, skill, or resource title..."
        filters={[
          {
            key: 'difficulty',
            label: 'Difficulty',
            value: difficulty,
            options: DIFFICULTY_OPTIONS,
            onChange: setDifficulty,
          },
          {
            key: 'type',
            label: 'Resource Type',
            value: resourceType,
            options: RESOURCE_TYPE_OPTIONS,
            onChange: setResourceType,
          },
          {
            key: 'sort',
            label: 'Sort By',
            value: sortBy,
            options: [
              { value: 'title', label: 'Title' },
              { value: 'skill', label: 'Skill' },
            ],
            onChange: setSortBy,
          },
        ]}
        onReset={() => {
          setSearch('');
          setDifficulty('');
          setResourceType('');
          setSortBy('title');
        }}
      />

      {isLoading ? (
        <LoadingIndicator label="Loading recommendations..." fullArea />
      ) : error ? (
        <ErrorState description={error} onRetry={loadRecommendations} />
      ) : !sortedResources.length ? (
        <EmptyState
          title={
            isConfigured ? 'No recommendations match your filters' : 'No recommendations loaded'
          }
          description={
            isConfigured
              ? 'Try clearing your search or filters.'
              : 'Connect the backend recommendations API to view personalized learning resources.'
          }
        />
      ) : (
        <div className="card-grid">
          {sortedResources.map((resource) => (
            <LearningResourceCard
              key={resource.id || resource.title}
              resource={resource}
              onViewDetails={setSelectedResource}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
        title={selectedResource?.title || 'Resource Details'}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedResource(null)}>
              Close
            </Button>
            {selectedResource?.url && (
              <a
                href={selectedResource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--primary"
              >
                <span>Open Resource</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </>
        }
      >
        {selectedResource && (
          <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {selectedResource.skillName && (
                <Badge variant="info">{selectedResource.skillName}</Badge>
              )}
              {selectedResource.type && (
                <Badge variant="neutral">{selectedResource.type}</Badge>
              )}
              {selectedResource.difficulty && (
                <Badge variant="warning">{selectedResource.difficulty}</Badge>
              )}
            </div>
            <p style={{ margin: 0 }}>{selectedResource.description || 'No description provided.'}</p>
            {selectedResource.reason && (
              <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                Recommended because: {selectedResource.reason}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
