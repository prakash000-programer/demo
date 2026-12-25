import './dashboard.css';

export function ProgressBar({
  label,
  value = 0,
  max = 100,
  variant = 'primary',
  showValue = true,
}) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.max(0, Math.min(value, safeMax));
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className="progress-bar-wrapper">
      {(label || showValue) && (
        <div className="progress-bar-header">
          <span className="progress-bar-label">{label}</span>
          {showValue && <span className="progress-bar-value">{percent}%</span>}
        </div>
      )}
      <div
        className="progress-bar-track"
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`progress-bar-fill progress-bar-fill--${variant}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
