import './common.css';

export function Badge({ children, variant = 'neutral', icon, className = '' }) {
  return (
    <span className={`badge badge--${variant} ${className}`.trim()}>
      {icon && (
        <span aria-hidden="true" style={{ display: 'inline-flex' }}>
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}
