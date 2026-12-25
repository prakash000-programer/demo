import { Card, EmptyState } from '../common';
import './dashboard.css';

export function ActivityList({
  title = 'Recent Activity',
  subtitle,
  items = [],
  emptyTitle = 'No recent activity',
  emptyDescription = 'Activity updates will appear here once events are recorded.',
}) {
  return (
    <Card title={title} subtitle={subtitle}>
      {!items.length ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <ul className="activity-list">
          {items.map((item) => (
            <li key={item.id} className="activity-item">
              <div>
                <div className="activity-title">{item.title}</div>
                {item.description && (
                  <div className="activity-meta">{item.description}</div>
                )}
              </div>
              {item.timestamp && <span className="activity-time">{item.timestamp}</span>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
