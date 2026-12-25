import { ExternalLink, Eye } from 'lucide-react';
import { Badge, Button, Card } from '../common';

/**
 * Reusable learning resource card.
 * Only renders an external link when the backend supplies a URL.
 */
export function LearningResourceCard({ resource, onViewDetails }) {
  return (
    <Card
      title={resource.title}
      subtitle={resource.skillName || 'General'}
      headerAction={
        resource.type && <Badge variant="info">{resource.type}</Badge>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye size={14} />}
            onClick={() => onViewDetails?.(resource)}
          >
            Details
          </Button>
          {resource.url && (
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary btn--sm"
            >
              <span>Open Resource</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {resource.difficulty && <Badge variant="neutral">{resource.difficulty}</Badge>}
          {resource.proficiencyLabel && (
            <Badge variant="success">{resource.proficiencyLabel}</Badge>
          )}
        </div>
        <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
          {resource.description || 'No description provided.'}
        </p>
      </div>
    </Card>
  );
}
