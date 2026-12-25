import { AlertTriangle, CheckCircle2, CircleDashed, Clock } from 'lucide-react';
import { Badge } from './Badge';

const STATUS_META = {
  READY: { label: 'Ready', variant: 'success', Icon: CheckCircle2 },
  COMPLETED: { label: 'Completed', variant: 'success', Icon: CheckCircle2 },
  ACTIVE: { label: 'Active', variant: 'info', Icon: CheckCircle2 },
  NEEDS_IMPROVEMENT: {
    label: 'Needs Improvement',
    variant: 'warning',
    Icon: AlertTriangle,
  },
  PENDING: { label: 'Pending', variant: 'warning', Icon: Clock },
  INCOMPLETE: { label: 'Incomplete', variant: 'neutral', Icon: CircleDashed },
};

/**
 * Accessible status badge using icon + readable label + semantic color
 * so status is never communicated by color alone.
 */
export function StatusBadge({ status, label }) {
  const meta = STATUS_META[status] || {
    label: label || status || 'Unknown',
    variant: 'neutral',
    Icon: CircleDashed,
  };
  const Icon = meta.Icon;

  return (
    <Badge variant={meta.variant} icon={<Icon size={13} />}>
      {label || meta.label}
    </Badge>
  );
}
