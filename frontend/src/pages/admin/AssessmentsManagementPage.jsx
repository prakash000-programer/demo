import { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  DataTable,
  ErrorState,
  Modal,
  SearchFilterBar,
  StatusBadge,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { assessmentService, isAdminResourceConfigured } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
];

export function AssessmentsManagementPage() {
  const isConfigured = isAdminResourceConfigured('assessments');

  const [assessments, setAssessments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  const loadAssessments = useCallback(async () => {
    if (!isConfigured) {
      setAssessments([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await assessmentService.list({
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

  const columns = [
    { key: 'title', label: 'Assessment Title' },
    {
      key: 'skills',
      label: 'Related Skills',
      render: (row) =>
        Array.isArray(row.skills) && row.skills.length
          ? row.skills.map((skill) => (
              <Badge key={skill} variant="info" className="mr-1">
                {skill}
              </Badge>
            ))
          : row.skillName || '—',
    },
    {
      key: 'totalQuestions',
      label: 'Questions',
      render: (row) => row.totalQuestions ?? '—',
    },
    {
      key: 'assignedAccount',
      label: 'Account / Audience',
      render: (row) => row.assignedAccount || '—',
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
        description="Administrative overview of technical MCQ assessments and assigned client accounts."
        breadcrumbs={[
          { label: 'Admin', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Assessments' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Assessments API pending">
          Configure <code>VITE_ADMIN_ASSESSMENTS_PATH</code> in <code>.env</code> once the
          backend contract is ready. Create/edit actions will be added when the documented
          API contract supports them.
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

      {error ? (
        <ErrorState description={error} onRetry={loadAssessments} />
      ) : (
        <DataTable
          caption="Assessments overview table"
          columns={columns}
          rows={assessments}
          isLoading={isLoading}
          emptyTitle={isConfigured ? 'No assessments found' : 'No assessment data loaded'}
          emptyDescription={
            isConfigured
              ? 'No assessments match your current search or filter.'
              : 'Connect the backend assessments endpoint to view live records.'
          }
          renderActions={(row) => (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Eye size={14} />}
              onClick={() => setSelectedAssessment(row)}
            >
              Details
            </Button>
          )}
        />
      )}

      <Modal
        isOpen={Boolean(selectedAssessment)}
        onClose={() => setSelectedAssessment(null)}
        title={selectedAssessment?.title || 'Assessment Details'}
        footer={<Button onClick={() => setSelectedAssessment(null)}>Close</Button>}
      >
        {selectedAssessment && (
          <div className="admin-detail-grid">
            <div>
              <div className="admin-detail-label">Account / Audience</div>
              <div className="admin-detail-value">
                {selectedAssessment.assignedAccount || '—'}
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Total Questions</div>
              <div className="admin-detail-value">
                {selectedAssessment.totalQuestions ?? '—'}
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Status</div>
              <div className="admin-detail-value">
                <StatusBadge status={selectedAssessment.status || 'PENDING'} />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
