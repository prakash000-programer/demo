import { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import {
  Alert,
  Button,
  DataTable,
  ErrorState,
  Modal,
  SearchFilterBar,
  StatusBadge,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { isTrainerResourceConfigured, trainerAssociateService } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const READINESS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'READY', label: 'Ready' },
  { value: 'NEEDS_IMPROVEMENT', label: 'Needs Improvement' },
  { value: 'INCOMPLETE', label: 'Incomplete' },
];

export function AssignedAssociatesPage() {
  const isConfigured = isTrainerResourceConfigured('associates');

  const [associates, setAssociates] = useState([]);
  const [search, setSearch] = useState('');
  const [readinessFilter, setReadinessFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const loadAssociates = useCallback(async () => {
    if (!isConfigured) {
      setAssociates([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await trainerAssociateService.list({
        search: search.trim(),
        readinessStatus: readinessFilter,
      });
      setAssociates(Array.isArray(response) ? response : response?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load assigned associates.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, readinessFilter]);

  useEffect(() => {
    loadAssociates();
  }, [loadAssociates]);

  const columns = [
    { key: 'name', label: 'Associate Name' },
    {
      key: 'accountName',
      label: 'Client Account',
      render: (row) => row.accountName || '—',
    },
    {
      key: 'assessmentScore',
      label: 'Assessment Score',
      render: (row) => (row.assessmentScore != null ? `${row.assessmentScore}%` : '—'),
    },
    {
      key: 'interviewsCompleted',
      label: 'Interviews',
      render: (row) => row.interviewsCompleted ?? '—',
    },
    {
      key: 'readinessStatus',
      label: 'Readiness',
      render: (row) => <StatusBadge status={row.readinessStatus || 'INCOMPLETE'} />,
    },
  ];

  return (
    <div className="section-stack">
      <PageHeader
        title="Assigned Associates"
        description="View associates authorized for your training assignments, their skills, assessment scores, and readiness."
        breadcrumbs={[
          { label: 'Trainer', to: ROUTES.TRAINER.DASHBOARD },
          { label: 'Assigned Associates' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Assigned associates API pending">
          Configure <code>VITE_TRAINER_ASSOCIATES_PATH</code> in <code>.env</code> once
          the backend contract is provided. Visibility is strictly enforced by backend
          assignments.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search assigned associates..."
        filters={[
          {
            key: 'readiness',
            label: 'Readiness Status',
            value: readinessFilter,
            options: READINESS_OPTIONS,
            onChange: setReadinessFilter,
          },
        ]}
        onReset={() => {
          setSearch('');
          setReadinessFilter('');
        }}
      />

      {error ? (
        <ErrorState description={error} onRetry={loadAssociates} />
      ) : (
        <DataTable
          caption="Assigned associates table"
          columns={columns}
          rows={associates}
          isLoading={isLoading}
          emptyTitle={
            isConfigured ? 'No assigned associates match your filter' : 'No associates loaded'
          }
          emptyDescription={
            isConfigured
              ? 'Try adjusting your search or filter.'
              : 'Connect the backend trainer associates endpoint to view assigned associates.'
          }
          renderActions={(row) => (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Eye size={14} />}
              onClick={() => setSelected(row)}
            >
              Details
            </Button>
          )}
        />
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Associate Details'}
        size="lg"
        footer={<Button onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected && (
          <div className="admin-detail-grid">
            <div>
              <div className="admin-detail-label">Client Account</div>
              <div className="admin-detail-value">{selected.accountName || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Assessment Score</div>
              <div className="admin-detail-value">
                {selected.assessmentScore != null ? `${selected.assessmentScore}%` : '—'}
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Interviews Completed</div>
              <div className="admin-detail-value">{selected.interviewsCompleted ?? '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Readiness Status</div>
              <div className="admin-detail-value">
                <StatusBadge status={selected.readinessStatus || 'INCOMPLETE'} />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
