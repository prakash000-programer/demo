import { AlertTriangle, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { Badge } from '../common';

/**
 * Displays backend-provided skill gap interpretation using icon + label + color.
 * Rules reference:
 *  - gap <= 0: Meets requirement
 *  - gap = 1:  Intermediate revision
 *  - gap = 2:  Structured practice
 *  - gap >= 3: Beginner-to-advanced learning path
 */
export function SkillStatusBadge({ gap, label }) {
  if (gap === null || gap === undefined) {
    return <Badge variant="neutral">{label || 'Not evaluated'}</Badge>;
  }

  if (gap <= 0) {
    return (
      <Badge variant="success" icon={<CheckCircle2 size={13} />}>
        {label || 'Meets requirement'}
      </Badge>
    );
  }

  if (gap === 1) {
    return (
      <Badge variant="info" icon={<BookOpen size={13} />}>
        {label || 'Intermediate revision'}
      </Badge>
    );
  }

  if (gap === 2) {
    return (
      <Badge variant="warning" icon={<Layers size={13} />}>
        {label || 'Structured practice'}
      </Badge>
    );
  }

  return (
    <Badge variant="danger" icon={<AlertTriangle size={13} />}>
      {label || 'Beginner-to-advanced path'}
    </Badge>
  );
}
