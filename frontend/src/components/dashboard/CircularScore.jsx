import './dashboard.css';

const VARIANT_COLORS = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
};

export function CircularScore({
  score = 0,
  size = 112,
  strokeWidth = 10,
  label = 'Score',
  variant = 'primary',
}) {
  const clamped = Math.max(0, Math.min(Number(score) || 0, 100));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="circular-score"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${clamped} percent`}
    >
      <svg
        width={size}
        height={size}
        className="circular-score-svg"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="circular-score-track"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={VARIANT_COLORS[variant] || VARIANT_COLORS.primary}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="circular-score-arc"
        />
      </svg>
      <div className="circular-score-label">
        <span className="circular-score-value">{clamped}%</span>
        <span className="circular-score-caption">{label}</span>
      </div>
    </div>
  );
}
