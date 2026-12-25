import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

export function ErrorState({
  title = 'Unable to load data',
  description = 'The backend service is currently unavailable or not configured.',
  onRetry,
  retryLabel = 'Retry',
}) {
  return (
    <EmptyState
      icon={<AlertCircle size={22} />}
      title={title}
      description={description}
      action={
        onRetry && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={onRetry}
          >
            {retryLabel}
          </Button>
        )
      }
    />
  );
}
