import { Inbox } from 'lucide-react';
import './common.css';

export function EmptyState({ title, description, action, icon }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon" aria-hidden="true">
        {icon || <Inbox size={20} />}
      </span>
      <h2 className="empty-state-title">{title}</h2>
      {description && <p className="empty-state-description">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
