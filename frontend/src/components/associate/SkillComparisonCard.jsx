import { Edit3, ShieldCheck } from 'lucide-react';
import { Badge, Button } from '../common';
import { SkillProficiencyIndicator } from '../dashboard';
import { SkillStatusBadge } from './SkillStatusBadge';
import './associate.css';

/**
 * Displays a visual comparison between an associate's current proficiency
 * and the read-only client account requirement returned by the backend.
 * Clearly distinguishes self-assessed vs verified proficiency.
 */
export function SkillComparisonCard({ skill, onEditSelfAssessed }) {
  const isVerified = Boolean(skill.isVerified || skill.verifiedLevel != null);
  const displayedCurrentLevel =
    skill.currentLevel ?? skill.verifiedLevel ?? skill.selfAssessedLevel ?? 0;

  return (
    <article className="skill-compare-card">
      <header className="skill-compare-header">
        <div>
          <h3 className="skill-compare-name">
            <span>{skill.skillName}</span>
            {skill.isCritical && <Badge variant="danger">Critical</Badge>}
          </h3>
          <div style={{ marginTop: 'var(--space-1)', display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            {isVerified ? (
              <Badge variant="success" icon={<ShieldCheck size={12} />}>
                Verified proficiency
              </Badge>
            ) : (
              <Badge variant="neutral">Self-assessed</Badge>
            )}
          </div>
        </div>
        <SkillStatusBadge gap={skill.gap} label={skill.interpretation || skill.gapLabel} />
      </header>

      <div className="skill-compare-meters">
        <SkillProficiencyIndicator
          skillName={isVerified ? 'Current (Verified)' : 'Current (Self-assessed)'}
          level={displayedCurrentLevel}
        />
        <SkillProficiencyIndicator
          skillName="Required (Account — Read-only)"
          level={skill.requiredLevel ?? 0}
        />
      </div>

      <footer className="skill-compare-meta">
        <span>
          {skill.gap != null ? `Backend Gap: ${skill.gap}` : 'Gap pending backend evaluation'}
        </span>
        {onEditSelfAssessed && skill.allowSelfUpdate && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Edit3 size={14} />}
            onClick={() => onEditSelfAssessed(skill)}
          >
            Update Self-Assessment
          </Button>
        )}
      </footer>
    </article>
  );
}
