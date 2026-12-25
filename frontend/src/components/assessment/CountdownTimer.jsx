import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import './assessment.css';

function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CountdownTimer({ initialSeconds, isRunning = true, onExpire }) {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    setRemaining(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!isRunning || remaining <= 0) return undefined;

    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, remaining, onExpire]);

  const variantClass =
    remaining <= 60
      ? 'exam-timer--danger'
      : remaining <= 300
        ? 'exam-timer--warning'
        : '';

  return (
    <div
      className={`exam-timer ${variantClass}`.trim()}
      role="timer"
      aria-live="off"
      aria-label={`Time remaining ${formatTime(remaining)}`}
    >
      <Clock size={16} aria-hidden="true" />
      <span>{formatTime(remaining)}</span>
    </div>
  );
}
