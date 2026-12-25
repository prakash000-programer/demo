import { Breadcrumb } from './Breadcrumb';
import './layout.css';

export function PageHeader({ title, description, breadcrumbs = [], actions }) {
  return (
    <div className="page-header">
      <div>
        {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
        <h1 className="page-header-title">{title}</h1>
        {description && <p className="page-header-description">{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}
