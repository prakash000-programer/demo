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
import { isAdminResourceConfigured, trainerService } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export function TrainersManagementPage() {
  const isConfigured = isAdminResourceConfigured('trainers');

  const [trainers, setTrainers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedTrainer, setSelectedTrainer] = useState(null);

  const loadTrainers = useCallback(async () => {
    if (!isConfigured) {
      setTrainers([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await trainerService.list({
        search: search.trim(),
        status: statusFilter,
      });
      setTrainers(Array.isArray(response) ? response : response?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load trainers.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, statusFilter]);

  useEffect(() => {
    loadTrainers();
  }, [loadTrainers]);

  const columns = [
    { key: 'name', label: 'Trainer Name' },
    { key: 'email', label: 'Email' },
    {
      key: 'assignedAssociatesCount',
      label: 'Assigned Associates',
      render: (row) => row.assignedAssociatesCount ?? '—',
    },
    {
      key: 'availability',
      label: 'Availability',
      render: (row) => row.availability || '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status === 'ACTIVE' ? 'ACTIVE' : 'INCOMPLETE'}
          label={row.status || 'Unknown'}
        />
      ),
    },
  ];

  return (
    <div className="section-stack">
      <PageHeader
        title="Trainers"
        description="Overview of trainers, assigned associate counts, availability, and status."
        breadcrumbs={[
          { label: 'Admin', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Trainers' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Trainers API pending">
          Configure <code>VITE_ADMIN_TRAINERS_PATH</code> in <code>.env</code> once the
          backend contract is ready. Create/edit/assignment mutations will be enabled when
          documented endpoints are available.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by trainer name or email..."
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
        <ErrorState description={error} onRetry={loadTrainers} />
      ) : (
        <DataTable
          caption="Trainers directory table"
          columns={columns}
          rows={trainers}
          isLoading={isLoading}
          emptyTitle={isConfigured ? 'No trainers found' : 'No trainer data loaded'}
          emptyDescription={
            isConfigured
              ? 'No trainers match your current search or filter.'
              : 'Connect the backend trainers endpoint to view live records.'
          }
          renderActions={(row) => (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Eye size={14} />}
              onClick={() => setSelectedTrainer(row)}
            >
              Details
            </Button>
          )}
        />
      )}

      <Modal
        isOpen={Boolean(selectedTrainer)}
        onClose={() => setSelectedTrainer(null)}
        title={selectedTrainer?.name || 'Trainer Details'}
        footer={<Button onClick={() => setSelectedTrainer(null)}>Close</Button>}
      >
        {selectedTrainer && (
          <div className="admin-detail-grid">
            <div>
              <div className="admin-detail-label">Email</div>
              <div className="admin-detail-value">{selectedTrainer.email || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Assigned Associates</div>
              <div className="admin-detail-value">
                {selectedTrainer.assignedAssociatesCount ?? '—'}
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Availability</div>
              <div className="admin-detail-value">{selectedTrainer.availability || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Status</div>
              <div className="admin-detail-value">
                <StatusBadge
                  status={selectedTrainer.status === 'ACTIVE' ? 'ACTIVE' : 'INCOMPLETE'}
                  label={selectedTrainer.status || 'Unknown'}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
