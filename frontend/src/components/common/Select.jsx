import { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import './common.css';

export function Select({
  label,
  id,
  options = [],
  placeholder,
  hint,
  error,
  required = false,
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const messageId = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined;

  return (
    <div className={`form-field ${className}`.trim()}>
      {label && (
        <label htmlFor={selectId} className="form-label">
          {label}
          {required && <span className="form-required" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        id={selectId}
        required={required}
        className={`form-input ${error ? 'form-input--error' : ''}`.trim()}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={messageId}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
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
