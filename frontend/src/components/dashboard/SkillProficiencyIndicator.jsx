import { PROFICIENCY_LEVELS } from '../../utils/constants';
import './dashboard.css';

export function SkillProficiencyIndicator({ skillName, level = 0, requiredLevel }) {
  const safeLevel = Math.max(0, Math.min(Number(level) || 0, 5));
  const levelInfo = PROFICIENCY_LEVELS.find((item) => item.value === safeLevel);
  const labelText = levelInfo ? `${safeLevel}/5 — ${levelInfo.label}` : `${safeLevel}/5`;

  return (
    <div className="skill-meter">
      <div className="skill-meter-header">
        <span className="skill-meter-name">{skillName}</span>
        <span className="skill-meter-level">
          {labelText}
          {requiredLevel ? ` (Req: ${requiredLevel})` : ''}
        </span>
      </div>
      <div
        className="skill-meter-bars"
        role="img"
        aria-label={`${skillName} proficiency ${labelText}`}
      >
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`skill-meter-segment ${
              step <= safeLevel ? 'skill-meter-segment--filled' : ''
            }`.trim()}
          />
        ))}
      </div>
    </div>
  );
}
