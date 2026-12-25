import { Alert } from './Alert';
import './common.css';

export function Toast({
  isOpen,
  variant = 'info',
  title,
  message,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      <Alert
        variant={variant}
        title={title}
        onClose={onClose}
        className="toast-item"
      >
        {message}
      </Alert>
    </div>
  );
}
