import './common.css';

export function LoadingIndicator({ label = 'Loading...', fullArea = false }) {
  return (
    <div
      className={`loading-indicator ${fullArea ? 'loading-indicator--fullscreen' : ''}`.trim()}
      role="status"
      aria-live="polite"
    >
      <span className="loading-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
