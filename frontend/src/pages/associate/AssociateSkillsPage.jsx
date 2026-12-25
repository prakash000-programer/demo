import { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { SkillComparisonCard } from '../../components/associate/SkillComparisonCard';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  Modal,
  Select,
  Toast,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import {
  associateSkillService,
  isAssociateResourceConfigured,
} from '../../services';
import { PROFICIENCY_LEVELS, ROUTES } from '../../utils/constants';
import '../../components/associate/associate.css';

const LEVEL_OPTIONS = PROFICIENCY_LEVELS.map((l) => ({
  value: String(l.value),
  label: `${l.value} — ${l.label}`,
}));

export function AssociateSkillsPage() {
  const isConfigured = isAssociateResourceConfigured('skills');

  const [accountName, setAccountName] = useState(null);
  const [skills, setSkills] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [editingSkill, setEditingSkill] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('3');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [toast, setToast] = useState(null);

  const loadSkills = useCallback(async () => {
    if (!isConfigured) {
      setSkills([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await associateSkillService.listSkills();
      setAccountName(response?.accountName || null);
      setSkills(Array.isArray(response) ? response : response?.skills || []);
    } catch (err) {
      setError(err.message || 'Could not load technical skills.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleOpenEdit = (skill) => {
    setEditingSkill(skill);
    setSelectedLevel(String(skill.selfAssessedLevel ?? skill.currentLevel ?? 1));
    setSaveError(null);
  };

  const handleSaveSelfAssessment = async () => {
    if (!editingSkill) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await associateSkillService.updateSelfProficiency(
        editingSkill.id,
        Number(selectedLevel)
      );
      setToast({
        variant: 'success',
        title: 'Self-assessment updated',
        message: `${editingSkill.skillName} self-assessed proficiency was updated.`,
      });
      setEditingSkill(null);
      await loadSkills();
    } catch (err) {
      setSaveError(err.message || 'Could not update self-assessed proficiency.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="section-stack">
      <PageHeader
        title="My Skills"
        description="Compare your self-assessed or verified proficiency against read-only client account requirements."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'My Skills' },
        ]}
        actions={
          <Badge variant="neutral" icon={<Lock size={12} />}>
            Account requirements are read-only
          </Badge>
        }
      />

      {accountName && (
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
          Assigned Account: <strong>{accountName}</strong>
        </div>
      )}

      {!isConfigured && (
        <Alert variant="info" title="Skills API pending">
          Configure <code>VITE_ASSOCIATE_SKILLS_PATH</code> in <code>.env</code> once
          the backend contract is provided. Self-assessed proficiency updates are only
          enabled when permitted by the backend.
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading technical skills..." fullArea />
      ) : error ? (
        <ErrorState description={error} onRetry={loadSkills} />
      ) : !skills.length ? (
        <EmptyState
          title={isConfigured ? 'No assigned skills found' : 'No skill data loaded'}
          description={
            isConfigured
              ? 'Your assigned client account does not currently list any required skills.'
              : 'Connect the backend skills API to view your required and current proficiency levels.'
          }
        />
      ) : (
        <div className="card-grid--2">
          {skills.map((skill) => (
            <SkillComparisonCard
              key={skill.id || skill.skillName}
              skill={skill}
              onEditSelfAssessed={handleOpenEdit}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(editingSkill)}
        onClose={isSaving ? undefined : () => setEditingSkill(null)}
        title={`Update Self-Assessment — ${editingSkill?.skillName || ''}`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setEditingSkill(null)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button isLoading={isSaving} onClick={handleSaveSelfAssessment}>
              Save Level
            </Button>
          </>
        }
      >
        <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
          {saveError && <Alert variant="error">{saveError}</Alert>}
          <p style={{ margin: 0, fontSize: 'var(--font-size-sm)' }}>
            Self-assessed proficiency is distinct from verified assessment scores and does
            not change account requirements.
          </p>
          <Select
            label="Self-Assessed Proficiency"
            value={selectedLevel}
            options={LEVEL_OPTIONS}
            onChange={(e) => setSelectedLevel(e.target.value)}
          />
        </div>
      </Modal>

      <Toast
        isOpen={Boolean(toast)}
        variant={toast?.variant}
        title={toast?.title}
        message={toast?.message}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
