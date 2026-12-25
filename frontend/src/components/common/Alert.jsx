import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import './common.css';

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export function Alert({
  variant = 'info',
  title,
  children,
  onClose,
  className = '',
}) {
  const Icon = ALERT_ICONS[variant] || Info;
  const role = variant === 'error' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div className={`alert alert--${variant} ${className}`.trim()} role={role}>
      <span className="alert-icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="alert-content">
        {title && <div className="alert-title">{title}</div>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Dismiss notification"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
