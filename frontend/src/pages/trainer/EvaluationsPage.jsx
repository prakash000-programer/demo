import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Input,
  Textarea,
  Toast,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { evaluationService, isTrainerResourceConfigured } from '../../services';
import { ROUTES } from '../../utils/constants';

/**
 * Interview evaluation submission form.
 * Does NOT calculate official interview scores client-side; backend defines
 * authoritative scoring rules and validation scale.
 */
export function EvaluationsPage() {
  const isConfigured = isTrainerResourceConfigured('evaluations');

  const [interviewId, setInterviewId] = useState('');
  const [technicalRating, setTechnicalRating] = useState('');
  const [communicationRating, setCommunicationRating] = useState('');
  const [problemSolvingRating, setProblemSolvingRating] = useState('');
  const [overallRating, setOverallRating] = useState('');
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [feedback, setFeedback] = useState('');

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [toast, setToast] = useState(null);

  const loadPending = useCallback(async () => {
    if (!isConfigured) return;
    try {
      await evaluationService.listPending();
    } catch {
      // Pending queue will display once endpoint contract is wired.
    }
  }, [isConfigured]);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!interviewId.trim()) nextErrors.interviewId = 'Interview ID is required.';
    if (!feedback.trim()) nextErrors.feedback = 'Trainer feedback is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setApiError(null);
    try {
      await evaluationService.submit(interviewId.trim(), {
        technicalRating: technicalRating ? Number(technicalRating) : null,
        communicationRating: communicationRating ? Number(communicationRating) : null,
        problemSolvingRating: problemSolvingRating ? Number(problemSolvingRating) : null,
        overallRating: overallRating ? Number(overallRating) : null,
        strengths: strengths.trim(),
        improvements: improvements.trim(),
        feedback: feedback.trim(),
      });
      setToast({
        variant: 'success',
        title: 'Evaluation submitted',
        message: 'The interview evaluation has been saved.',
      });
      setInterviewId('');
      setTechnicalRating('');
      setCommunicationRating('');
      setProblemSolvingRating('');
      setOverallRating('');
      setStrengths('');
      setImprovements('');
      setFeedback('');
    } catch (err) {
      setApiError(err.message || 'Could not submit evaluation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="section-stack">
      <PageHeader
        title="Evaluations"
        description="Evaluate associate mock interview performance and submit structured feedback."
        breadcrumbs={[
          { label: 'Trainer', to: ROUTES.TRAINER.DASHBOARD },
          { label: 'Evaluations' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Evaluations API pending">
          Configure <code>VITE_TRAINER_EVALUATIONS_PATH</code> in <code>.env</code> once
          the backend contract is provided. Official interview scoring rules are owned by
          the backend.
        </Alert>
      )}

      <Card
        title="Submit Interview Evaluation"
        subtitle="Criteria and scoring scale align with the agreed backend contract"
      >
        <form
          onSubmit={handleSubmit}
          className="section-stack"
          style={{ gap: 'var(--space-4)' }}
          noValidate
        >
          {apiError && <Alert variant="error">{apiError}</Alert>}

          <Input
            label="Interview ID"
            placeholder="Select or enter interview identifier"
            value={interviewId}
            error={errors.interviewId}
            required
            onChange={(e) => {
              setInterviewId(e.target.value);
              if (errors.interviewId) {
                setErrors((p) => ({ ...p, interviewId: undefined }));
              }
            }}
          />

          <div className="form-grid">
            <Input
              label="Technical Knowledge Rating"
              type="number"
              placeholder="Backend-defined scale"
              value={technicalRating}
              onChange={(e) => setTechnicalRating(e.target.value)}
            />
            <Input
              label="Communication Rating"
              type="number"
              placeholder="Backend-defined scale"
              value={communicationRating}
              onChange={(e) => setCommunicationRating(e.target.value)}
            />
            <Input
              label="Problem-Solving Rating"
              type="number"
              placeholder="Backend-defined scale"
              value={problemSolvingRating}
              onChange={(e) => setProblemSolvingRating(e.target.value)}
            />
            <Input
              label="Overall Performance Rating"
              type="number"
              placeholder="Backend-defined scale"
              value={overallRating}
              onChange={(e) => setOverallRating(e.target.value)}
            />
          </div>

          <Textarea
            label="Strengths"
            placeholder="Highlight key strengths demonstrated during the interview..."
            value={strengths}
            onChange={(e) => setStrengths(e.target.value)}
          />
          <Textarea
            label="Areas for Improvement"
            placeholder="Identify specific topics or skills to improve..."
            value={improvements}
            onChange={(e) => setImprovements(e.target.value)}
          />
          <Textarea
            label="Trainer Feedback"
            placeholder="Provide constructive summary feedback..."
            value={feedback}
            error={errors.feedback}
            required
            onChange={(e) => {
              setFeedback(e.target.value);
              if (errors.feedback) {
                setErrors((p) => ({ ...p, feedback: undefined }));
              }
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" isLoading={isSubmitting}>
              Submit Evaluation
            </Button>
          </div>
        </form>
      </Card>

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
