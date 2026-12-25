import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PROFICIENCY_LEVELS } from '../../utils/constants';
import { Alert, Badge, Button, EmptyState, Input, Select } from '../common';
import './admin.css';

const LEVEL_OPTIONS = PROFICIENCY_LEVELS.map((level) => ({
  value: String(level.value),
  label: `${level.value} — ${level.label}`,
}));

function getLevelLabel(value) {
  const match = PROFICIENCY_LEVELS.find((l) => l.value === Number(value));
  return match ? `${match.value} — ${match.label}` : String(value);
}

/**
 * Reusable account-specific skill requirement editor.
 * Uses clear proficiency labels (1 — Awareness through 5 — Expert).
 * Does not perform backend skill-gap calculation.
 */
export function SkillRequirementEditor({
  skills = [],
  onChange,
  onSave,
  isSaving = false,
  apiError = null,
}) {
  const [newSkillName, setNewSkillName] = useState('');
  const [newRequiredLevel, setNewRequiredLevel] = useState('3');
  const [newIsCritical, setNewIsCritical] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const handleAddSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) {
      setValidationError('Enter a skill name before adding.');
      return;
    }
    const exists = skills.some(
      (s) => s.skillName.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setValidationError(`"${trimmed}" is already in this requirement list.`);
      return;
    }

    const updated = [
      ...skills,
      {
        id: `draft-${Date.now()}`,
        skillName: trimmed,
        requiredLevel: Number(newRequiredLevel),
        isCritical: newIsCritical,
      },
    ];
    onChange?.(updated);
    setNewSkillName('');
    setNewRequiredLevel('3');
    setNewIsCritical(false);
    setValidationError(null);
  };

  const handleLevelChange = (id, levelValue) => {
    onChange?.(
      skills.map((item) =>
        item.id === id ? { ...item, requiredLevel: Number(levelValue) } : item
      )
    );
  };

  const handleCriticalToggle = (id) => {
    onChange?.(
      skills.map((item) =>
        item.id === id ? { ...item, isCritical: !item.isCritical } : item
      )
    );
  };

  const handleRemove = (id) => {
    onChange?.(skills.filter((item) => item.id !== id));
  };

  return (
    <div className="section-stack" style={{ gap: 'var(--space-4)' }}>
      {apiError && (
        <Alert variant="error" title="Could not save skill requirements">
          {apiError}
        </Alert>
      )}
      {validationError && <Alert variant="warning">{validationError}</Alert>}

      {!skills.length ? (
        <EmptyState
          title="No skill requirements configured"
          description="Add the technical skills and proficiency levels required for this client account below."
        />
      ) : (
        <div className="skill-editor-list">
          {skills.map((skill) => (
            <div key={skill.id} className="skill-editor-row">
              <div>
                <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>
                  {skill.skillName}
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                  Current: {getLevelLabel(skill.requiredLevel)}
                  {skill.isCritical && (
                    <span style={{ marginLeft: 'var(--space-2)' }}>
                      <Badge variant="danger">Critical</Badge>
                    </span>
                  )}
                </div>
              </div>

              <Select
                label="Required Level"
                value={String(skill.requiredLevel)}
                options={LEVEL_OPTIONS}
                onChange={(e) => handleLevelChange(skill.id, e.target.value)}
              />

              <label className="skill-editor-critical">
                <input
                  type="checkbox"
                  checked={Boolean(skill.isCritical)}
                  onChange={() => handleCriticalToggle(skill.id)}
                />
                <span>Critical</span>
              </label>

              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${skill.skillName}`}
                leftIcon={<Trash2 size={15} />}
                onClick={() => handleRemove(skill.id)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="skill-editor-add-row">
        <Input
          label="Add Skill"
          placeholder="e.g., Java, SQL, REST API"
          value={newSkillName}
          onChange={(e) => {
            setNewSkillName(e.target.value);
            if (validationError) setValidationError(null);
          }}
        />
        <Select
          label="Required Proficiency"
          value={newRequiredLevel}
          options={LEVEL_OPTIONS}
          onChange={(e) => setNewRequiredLevel(e.target.value)}
        />
        <label className="skill-editor-critical" style={{ minHeight: 38 }}>
          <input
            type="checkbox"
            checked={newIsCritical}
            onChange={(e) => setNewIsCritical(e.target.checked)}
          />
          <span>Critical</span>
        </label>
        <Button
          variant="secondary"
          leftIcon={<Plus size={15} />}
          onClick={handleAddSkill}
        >
          Add Skill
        </Button>
      </div>

      {onSave && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button isLoading={isSaving} onClick={() => onSave(skills)}>
            Save Configuration
          </Button>
        </div>
      )}
    </div>
  );
}
