import { useCallback, useEffect, useState } from 'react';
import { Calendar, Eye, Plus, XCircle } from 'lucide-react';
import {
  Alert,
  Button,
  ConfirmationDialog,
  DataTable,
  ErrorState,
  Input,
  Modal,
  SearchFilterBar,
  Select,
  StatusBadge,
  Textarea,
  Toast,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { interviewService, isTrainerResourceConfigured } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Upcoming / Pending' },
  { value: 'COMPLETED', label: 'Completed' },
];

const INTERVIEW_TYPE_OPTIONS = [
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'SYSTEM_DESIGN', label: 'System Design' },
  { value: 'BEHAVIORAL', label: 'Behavioral' },
  { value: 'CLIENT_MOCK', label: 'Client Mock' },
];

export function MockInterviewsPage() {
  const isConfigured = isTrainerResourceConfigured('interviews');

  const [interviews, setInterviews] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Schedule modal
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [associateId, setAssociateId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [interviewType, setInterviewType] = useState('TECHNICAL');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [detailsTarget, setDetailsTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [toast, setToast] = useState(null);

  const loadInterviews = useCallback(async () => {
    if (!isConfigured) {
      setInterviews([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await interviewService.list({
        search: search.trim(),
        status: statusFilter,
      });
      setInterviews(Array.isArray(response) ? response : response?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load mock interviews.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, statusFilter]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const handleSchedule = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!associateId.trim()) nextErrors.associateId = 'Associate ID or selection is required.';
    if (!scheduledAt) nextErrors.scheduledAt = 'Date and time are required.';
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setFormError(null);
    try {
      await interviewService.schedule({
        associateId: associateId.trim(),
        scheduledAt,
        interviewType,
        notes: notes.trim(),
      });
      setToast({
        variant: 'success',
        title: 'Interview scheduled',
        message: 'The mock interview has been scheduled.',
      });
      setIsScheduleOpen(false);
      setAssociateId('');
      setScheduledAt('');
      setNotes('');
      await loadInterviews();
    } catch (err) {
      setFormError(err.message || 'Could not schedule mock interview.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelInterview = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await interviewService.cancel(cancelTarget.id);
      setToast({
        variant: 'success',
        title: 'Interview cancelled',
        message: 'The mock interview was cancelled.',
      });
      setCancelTarget(null);
      await loadInterviews();
    } catch (err) {
      setToast({
        variant: 'error',
        title: 'Cancellation failed',
        message: err.message || 'Could not cancel the interview.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const columns = [
    { key: 'associateName', label: 'Associate' },
    { key: 'scheduledAt', label: 'Date & Time' },
    { key: 'interviewType', label: 'Type' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status || 'PENDING'} />,
    },
  ];

  return (
    <div className="section-stack">
      <PageHeader
        title="Mock Interviews"
        description="Schedule, view, and manage mock interview sessions for assigned associates."
        breadcrumbs={[
          { label: 'Trainer', to: ROUTES.TRAINER.DASHBOARD },
          { label: 'Mock Interviews' },
        ]}
        actions={
          <Button leftIcon={<Plus size={16} />} onClick={() => setIsScheduleOpen(true)}>
            Schedule Interview
          </Button>
        }
      />

      {!isConfigured && (
        <Alert variant="info" title="Mock interviews API pending">
          Configure <code>VITE_TRAINER_INTERVIEWS_PATH</code> in <code>.env</code> once
          the backend contract is provided.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by associate name..."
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

      {error ? (
        <ErrorState description={error} onRetry={loadInterviews} />
      ) : (
        <DataTable
          caption="Mock interviews table"
          columns={columns}
          rows={interviews}
          isLoading={isLoading}
          emptyTitle={isConfigured ? 'No mock interviews found' : 'No interviews loaded'}
          emptyDescription={
            isConfigured
              ? 'Schedule a new mock interview or adjust your filters.'
              : 'Connect the backend interviews endpoint to view and schedule sessions.'
          }
          renderActions={(row) => (
            <>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Eye size={14} />}
                onClick={() => setDetailsTarget(row)}
              >
                Details
              </Button>
              {row.status !== 'COMPLETED' && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<XCircle size={14} />}
                  onClick={() => setCancelTarget(row)}
                >
                  Cancel
                </Button>
              )}
            </>
          )}
        />
      )}

      {/* Schedule Interview Modal */}
      <Modal
        isOpen={isScheduleOpen}
        onClose={isSubmitting ? undefined : () => setIsScheduleOpen(false)}
        title="Schedule Mock Interview"
        size="lg"
      >
        <form
          onSubmit={handleSchedule}
          className="section-stack"
          style={{ gap: 'var(--space-4)' }}
          noValidate
        >
          {formError && <Alert variant="error">{formError}</Alert>}
          <div className="form-grid">
            <Input
              label="Assigned Associate ID"
              placeholder="Provided by backend assignments"
              value={associateId}
              error={formErrors.associateId}
              required
              onChange={(e) => {
                setAssociateId(e.target.value);
                if (formErrors.associateId) {
                  setFormErrors((p) => ({ ...p, associateId: undefined }));
                }
              }}
            />
            <Input
              label="Date & Time"
              type="datetime-local"
              value={scheduledAt}
              error={formErrors.scheduledAt}
              required
              onChange={(e) => {
                setScheduledAt(e.target.value);
                if (formErrors.scheduledAt) {
                  setFormErrors((p) => ({ ...p, scheduledAt: undefined }));
                }
              }}
            />
          </div>
          <Select
            label="Interview Type"
            value={interviewType}
            options={INTERVIEW_TYPE_OPTIONS}
            onChange={(e) => setInterviewType(e.target.value)}
          />
          <Textarea
            label="Session Notes"
            placeholder="Topics or focus areas for the mock interview..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <Button
              variant="outline"
              onClick={() => setIsScheduleOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting} leftIcon={<Calendar size={14} />}>
              Schedule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailsTarget)}
        onClose={() => setDetailsTarget(null)}
        title="Interview Details"
        footer={<Button onClick={() => setDetailsTarget(null)}>Close</Button>}
      >
        {detailsTarget && (
          <div className="admin-detail-grid">
            <div>
              <div className="admin-detail-label">Associate</div>
              <div className="admin-detail-value">{detailsTarget.associateName || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Date &amp; Time</div>
              <div className="admin-detail-value">{detailsTarget.scheduledAt || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Type</div>
              <div className="admin-detail-value">{detailsTarget.interviewType || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Status</div>
              <div className="admin-detail-value">
                <StatusBadge status={detailsTarget.status || 'PENDING'} />
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Mock Interview"
        message={`Are you sure you want to cancel the interview with ${cancelTarget?.associateName || 'this associate'}?`}
        confirmLabel="Cancel Interview"
        variant="danger"
        isLoading={isCancelling}
        onConfirm={handleCancelInterview}
        onClose={() => setCancelTarget(null)}
      />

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
