import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  Flag,
  Play,
  RotateCcw,
} from 'lucide-react';
import { CountdownTimer } from '../../components/assessment/CountdownTimer';
import { QuestionPalette } from '../../components/assessment/QuestionPalette';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmationDialog,
  DataTable,
  ErrorState,
  LoadingIndicator,
  Modal,
  SearchFilterBar,
  StatusBadge,
} from '../../components/common';
import { CircularScore, ProgressBar } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import {
  associateAssessmentService,
  isLearningResourceConfigured,
} from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/assessment/assessment.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
];

/**
 * Displays backend-provided recommendation tier label.
 * Rules reference: <60% Topic revision | 60-75% Practice questions | >75% Advanced exercises.
 * Does NOT calculate official scores or override backend recommendation tiers.
 */
function getRecommendationTierBadge(result) {
  if (result?.recommendation) return result.recommendation;
  const score = result?.scorePercent;
  if (score == null) return 'Pending backend evaluation';
  if (score < 60) return 'Topic revision';
  if (score <= 75) return 'Practice questions';
  return 'Advanced exercises';
}

export function AssociateAssessmentsPage() {
  const isConfigured = isLearningResourceConfigured('assessments');

  // Modes: 'list' | 'exam' | 'result'
  const [viewMode, setViewMode] = useState('list');
  const [assessments, setAssessments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Instructions modal
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  // Active exam state
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [reviewFlags, setReviewFlags] = useState({});
  const [isConfirmSubmitOpen, setIsConfirmSubmitOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [examError, setExamError] = useState(null);
  const submittingRef = useRef(false);

  // Result state
  const [result, setResult] = useState(null);

  const loadAssessments = useCallback(async () => {
    if (!isConfigured) {
      setAssessments([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await associateAssessmentService.list({
        search: search.trim(),
        status: statusFilter,
      });
      setAssessments(Array.isArray(response) ? response : response?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load assessments.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, statusFilter]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const handleStartAssessment = async (assessment) => {
    setError(null);
    try {
      const attempt = await associateAssessmentService.startAttempt(assessment.id);
      setActiveAttempt({
        assessmentId: assessment.id,
        attemptId: attempt?.attemptId,
        title: attempt?.title || assessment.title,
        durationSeconds: (attempt?.durationMinutes || assessment.durationMinutes || 30) * 60,
        questions: attempt?.questions || [],
      });
      setAnswers({});
      setReviewFlags({});
      setCurrentIndex(0);
      setExamError(null);
      setSelectedAssessment(null);
      setViewMode('exam');
    } catch (err) {
      setError(err.message || 'Unable to start assessment.');
    }
  };

  const handleViewResult = async (assessment) => {
    setError(null);
    try {
      const res = await associateAssessmentService.getResult(assessment.id);
      setResult(res);
      setViewMode('result');
    } catch (err) {
      setError(err.message || 'Unable to load assessment result.');
    }
  };

  const handleSelectOption = (question, optionId) => {
    setAnswers((prev) => {
      if (question.multipleSelect) {
        const current = Array.isArray(prev[question.id]) ? prev[question.id] : [];
        const exists = current.includes(optionId);
        return {
          ...prev,
          [question.id]: exists
            ? current.filter((id) => id !== optionId)
            : [...current, optionId],
        };
      }
      return { ...prev, [question.id]: optionId };
    });
  };

  const handleClearAnswer = (questionId) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleToggleReview = (questionId) => {
    setReviewFlags((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleSubmitExam = useCallback(async () => {
    if (!activeAttempt || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setExamError(null);

    try {
      const res = await associateAssessmentService.submitAttempt(
        activeAttempt.assessmentId,
        {
          attemptId: activeAttempt.attemptId,
          answers: Object.entries(answers).map(([questionId, selected]) => ({
            questionId,
            selectedOptions: Array.isArray(selected) ? selected : [selected],
          })),
        }
      );
      setResult(res);
      setIsConfirmSubmitOpen(false);
      setViewMode('result');
    } catch (err) {
      setExamError(
        err.message || 'Submission failed. Your selected answers are preserved — please retry.'
      );
      setIsConfirmSubmitOpen(false);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [activeAttempt, answers]);

  // === EXAM MODE ===
  if (viewMode === 'exam' && activeAttempt) {
    const questions = activeAttempt.questions;
    const currentQuestion = questions[currentIndex];
    const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
    const answeredCount = questions.filter((q) => {
      const val = answers[q.id];
      return Array.isArray(val) ? val.length > 0 : Boolean(val);
    }).length;

    return (
      <div className="section-stack">
        <div className="exam-topbar">
          <div>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>
              {activeAttempt.title}
            </h1>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
              Question {currentIndex + 1} of {questions.length} &middot; {answeredCount} answered
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <CountdownTimer
              initialSeconds={activeAttempt.durationSeconds}
              isRunning={!isSubmitting}
              onExpire={handleSubmitExam}
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsConfirmSubmitOpen(true)}
              disabled={isSubmitting}
            >
              Submit Assessment
            </Button>
          </div>
        </div>

        {examError && (
          <Alert variant="error" title="Submission issue" onClose={() => setExamError(null)}>
            {examError}
          </Alert>
        )}

        {currentQuestion ? (
          <div className="exam-layout">
            <Card
              title={`Question ${currentIndex + 1}`}
              subtitle={
                currentQuestion.multipleSelect
                  ? 'Select all that apply'
                  : 'Select one option'
              }
              headerAction={
                reviewFlags[currentQuestion.id] && (
                  <Badge variant="warning" icon={<Flag size={12} />}>
                    Marked for review
                  </Badge>
                )
              }
            >
              <p style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-medium)' }}>
                {currentQuestion.text}
              </p>

              <div className="exam-options" role="group" aria-label="Answer options">
                {(currentQuestion.options || []).map((opt) => {
                  const isSelected = currentQuestion.multipleSelect
                    ? Array.isArray(currentAnswer) && currentAnswer.includes(opt.id)
                    : currentAnswer === opt.id;

                  return (
                    <label
                      key={opt.id}
                      className={`exam-option ${isSelected ? 'exam-option--selected' : ''}`.trim()}
                    >
                      <input
                        type={currentQuestion.multipleSelect ? 'checkbox' : 'radio'}
                        name={`question-${currentQuestion.id}`}
                        checked={isSelected}
                        onChange={() => handleSelectOption(currentQuestion, opt.id)}
                      />
                      <span>{opt.text}</span>
                    </label>
                  );
                })}
              </div>

              <div className="exam-nav-actions">
                <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Flag size={14} />}
                    onClick={() => handleToggleReview(currentQuestion.id)}
                  >
                    {reviewFlags[currentQuestion.id] ? 'Unmark Review' : 'Mark for Review'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<RotateCcw size={14} />}
                    onClick={() => handleClearAnswer(currentQuestion.id)}
                  >
                    Clear Answer
                  </Button>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<ArrowLeft size={14} />}
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRight size={14} />}
                    disabled={currentIndex >= questions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            </Card>

            <QuestionPalette
              questions={questions}
              currentIndex={currentIndex}
              answers={answers}
              reviewFlags={reviewFlags}
              onSelect={setCurrentIndex}
            />
          </div>
        ) : (
          <Alert variant="warning">No questions were returned for this attempt.</Alert>
        )}

        <ConfirmationDialog
          isOpen={isConfirmSubmitOpen}
          title="Submit Assessment"
          message={`You have answered ${answeredCount} of ${questions.length} questions. Submit now? You cannot change answers after submission.`}
          confirmLabel="Confirm Submit"
          variant="primary"
          isLoading={isSubmitting}
          onConfirm={handleSubmitExam}
          onClose={() => setIsConfirmSubmitOpen(false)}
        />
      </div>
    );
  }

  // === RESULT MODE ===
  if (viewMode === 'result' && result) {
    const score = result.scorePercent ?? 0;
    const scoreVariant = score > 75 ? 'success' : score >= 60 ? 'warning' : 'error';

    return (
      <div className="section-stack">
        <PageHeader
          title="Assessment Result"
          description={result.title || 'Authoritative evaluation returned by the backend'}
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft size={15} />}
              onClick={() => {
                setViewMode('list');
                loadAssessments();
              }}
            >
              Back to Assessments
            </Button>
          }
        />

        <div className="card-grid--2">
          <Card title="Overall Score" subtitle="Backend-evaluated result">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
              <CircularScore score={score} label="Score" variant={scoreVariant} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                  Recommendation Category
                </div>
                <Badge variant={scoreVariant} icon={<Award size={13} />}>
                  {getRecommendationTierBadge(result)}
                </Badge>
              </div>
            </div>
          </Card>

          <Card title="Recommendation Rules Reference" subtitle="Standard PrepDeploy thresholds">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
              <div><strong>Below 60%:</strong> Topic revision</div>
              <div><strong>60–75%:</strong> Practice questions</div>
              <div><strong>Above 75%:</strong> Advanced exercises</div>
            </div>
          </Card>
        </div>

        <Card title="Topic-wise Performance" subtitle="Breakdown returned by backend">
          {Array.isArray(result.topics) && result.topics.length ? (
            <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
              {result.topics.map((topic) => (
                <ProgressBar
                  key={topic.name}
                  label={topic.name}
                  value={topic.scorePercent ?? 0}
                  variant={
                    (topic.scorePercent ?? 0) > 75
                      ? 'success'
                      : (topic.scorePercent ?? 0) >= 60
                        ? 'warning'
                        : 'error'
                  }
                />
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
              No topic-wise breakdown was returned for this assessment.
            </p>
          )}
        </Card>
      </div>
    );
  }

  // === LIST MODE ===
  const columns = [
    { key: 'title', label: 'Assessment Title' },
    {
      key: 'skillName',
      label: 'Skill / Topic',
      render: (row) => row.skillName || '—',
    },
    {
      key: 'questionCount',
      label: 'Questions',
      render: (row) => row.questionCount ?? '—',
    },
    {
      key: 'durationMinutes',
      label: 'Duration',
      render: (row) => (row.durationMinutes ? `${row.durationMinutes} min` : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status || 'PENDING'} />,
    },
  ];

  return (
    <div className="section-stack">
      <PageHeader
        title="Assessments"
        description="Review assigned MCQ assessments, read instructions, take exams, and view evaluated results."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'Assessments' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Assessments API pending">
          Configure <code>VITE_ASSOCIATE_ASSESSMENTS_PATH</code> in <code>.env</code> once
          the backend contract is provided. Official scoring and recommendation categories
          are always calculated by the backend.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by assessment title or skill..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: STATUS_OPTIONS,
            onChange: setStatusFilter,
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
        }}
      />

      {isLoading ? (
        <LoadingIndicator label="Loading assessments..." fullArea />
      ) : error ? (
        <ErrorState description={error} onRetry={loadAssessments} />
      ) : (
        <DataTable
          caption="Associate assessments table"
          columns={columns}
          rows={assessments}
          emptyTitle={
            isConfigured ? 'No assessments match your filter' : 'No assessments loaded'
          }
          emptyDescription={
            isConfigured
              ? 'Adjust your search or status filter.'
              : 'Connect the backend assessments endpoint to view and take assigned assessments.'
          }
          renderActions={(row) =>
            row.status === 'COMPLETED' ? (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CheckCircle2 size={14} />}
                onClick={() => handleViewResult(row)}
              >
                View Result
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Eye size={14} />}
                onClick={() => setSelectedAssessment(row)}
              >
                Instructions
              </Button>
            )
          }
        />
      )}

      {/* Assessment Instructions Modal */}
      <Modal
        isOpen={Boolean(selectedAssessment)}
        onClose={() => setSelectedAssessment(null)}
        title={selectedAssessment?.title || 'Assessment Instructions'}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedAssessment(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={<Play size={14} />}
              onClick={() => handleStartAssessment(selectedAssessment)}
            >
              Start Assessment
            </Button>
          </>
        }
      >
        {selectedAssessment && (
          <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
            <p style={{ margin: 0 }}>
              {selectedAssessment.instructions ||
                'Read each question carefully. You can mark questions for review, clear answers, and navigate freely before submitting.'}
            </p>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
              Questions: <strong>{selectedAssessment.questionCount ?? '—'}</strong> &middot;
              Duration: <strong>{selectedAssessment.durationMinutes ? `${selectedAssessment.durationMinutes} min` : '—'}</strong>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
