import { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import './common.css';

export function Textarea({
  label,
  id,
  hint,
  error,
  required = false,
  rows = 4,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const messageId = error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined;

  return (
    <div className={`form-field ${className}`.trim()}>
      {label && (
        <label htmlFor={textareaId} className="form-label">
          {label}
          {required && <span className="form-required" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        className={`form-input form-input--textarea ${error ? 'form-input--error' : ''}`.trim()}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={messageId}
        {...props}
      />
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
