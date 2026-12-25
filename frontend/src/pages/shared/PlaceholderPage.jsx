import { Badge, Card, EmptyState } from '../../components/common';
import { PageHeader } from '../../components/layout';

/**
 * Reusable Phase 01 placeholder page used to verify routing and role layouts
 * before business features are implemented in later phases.
 */
export function PlaceholderPage({ title, roleLabel, description }) {
  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={<Badge variant="info">{roleLabel}</Badge>}
      />

      <div className="card-grid" style={{ marginBottom: 'var(--space-5)' }}>
        <Card title="Module Status" subtitle="Phase 01 Foundation">
          <Badge variant="warning">Pending Implementation</Badge>
        </Card>
        <Card title="Backend Dependency" subtitle="REST API Contract">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
            Waiting on confirmed API endpoints from the backend team.
          </span>
        </Card>
      </div>

      <EmptyState
        title={`${title} view is ready for implementation`}
        description="Routing, navigation, and responsive layout foundations are in place. Feature UI and API integration will be added in an upcoming phase."
      />
    </div>
  );
}
