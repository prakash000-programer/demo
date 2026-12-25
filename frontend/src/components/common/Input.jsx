import { useId } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import './common.css';

export function Input({
  label,
  id,
  hint,
  error,
  type = 'text',
  required = false,
  leftIcon,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const messageId = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  const resolvedIcon = leftIcon ?? (type === 'search' ? <Search size={16} /> : null);

  return (
    <div className={`form-field ${className}`.trim()}>
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
          {required && <span className="form-required" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="form-input-wrapper">
        {resolvedIcon && (
          <span className="form-input-icon" aria-hidden="true">
            {resolvedIcon}
          </span>
        )}
        <input
          id={inputId}
          type={type}
          required={required}
          className={[
            'form-input',
            resolvedIcon ? 'form-input--with-icon' : '',
            error ? 'form-input--error' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={messageId}
          {...props}
        />
      </div>
      {error && (
        <span id={messageId} className="form-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
      {!error && hint && (
        <span id={messageId} className="form-hint">
          {hint}
        </span>
      )}
    </div>
  );
}
