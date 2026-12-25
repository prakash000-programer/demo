import { BarChart3 } from 'lucide-react';
import { Card, EmptyState } from '../common';
import './dashboard.css';

/**
 * Fluid container prepared for chart libraries in future dashboard phases.
 */
export function ChartContainer({
  title,
  subtitle,
  headerAction,
  children,
  emptyTitle = 'Chart data pending',
  emptyDescription = 'Live chart visualizations will populate once backend APIs are connected.',
}) {
  return (
    <Card title={title} subtitle={subtitle} headerAction={headerAction}>
      <div className="chart-container-body">
        {children || (
          <EmptyState
            icon={<BarChart3 size={20} />}
            title={emptyTitle}
            description={emptyDescription}
          />
        )}
      </div>
    </Card>
  );
}
