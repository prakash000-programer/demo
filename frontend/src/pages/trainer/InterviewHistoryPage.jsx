import { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import {
  Alert,
  Button,
  DataTable,
  ErrorState,
  Modal,
  Pagination,
  SearchFilterBar,
  StatusBadge,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { interviewHistoryService, isTrainerResourceConfigured } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'PENDING', label: 'Pending' },
];

export function InterviewHistoryPage() {
  const isConfigured = isTrainerResourceConfigured('history');

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const loadHistory = useCallback(async () => {
    if (!isConfigured) {
      setItems([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await interviewHistoryService.list({
        search: search.trim(),
        status: statusFilter,
        page,
      });
      const list = Array.isArray(response) ? response : response?.items || [];
      setItems(list);
      setTotalPages(response?.totalPages || 1);
      setTotalItems(response?.totalItems ?? list.length);
    } catch (err) {
      setError(err.message || 'Unable to load interview history.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, statusFilter, page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const columns = [
    { key: 'associateName', label: 'Associate Name' },
    { key: 'interviewDate', label: 'Interview Date' },
    { key: 'interviewType', label: 'Type' },
    {
      key: 'evaluationStatus',
      label: 'Evaluation Status',
      render: (row) => <StatusBadge status={row.evaluationStatus || 'PENDING'} />,
    },
    {
      key: 'performanceSummary',
      label: 'Performance Summary',
      render: (row) => row.performanceSummary || '—',
    },
  ];

  return (
    <div className="section-stack">
      <PageHeader
        title="Interview History"
        description="Review past mock interviews, evaluation statuses, and trainer feedback."
        breadcrumbs={[
          { label: 'Trainer', to: ROUTES.TRAINER.DASHBOARD },
          { label: 'Interview History' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Interview history API pending">
          Configure <code>VITE_TRAINER_HISTORY_PATH</code> in <code>.env</code> once the
          backend contract is provided.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by associate name..."
        filters={[
          {
            key: 'status',
            label: 'Evaluation Status',
            value: statusFilter,
            options: STATUS_OPTIONS,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          setPage(1);
        }}
      />

      {error ? (
        <ErrorState description={error} onRetry={loadHistory} />
      ) : (
        <>
          <DataTable
            caption="Interview history table"
            columns={columns}
            rows={items}
            isLoading={isLoading}
            emptyTitle={
              isConfigured ? 'No history records found' : 'No interview history loaded'
            }
            emptyDescription={
              isConfigured
                ? 'Try adjusting your search or status filter.'
                : 'Connect the backend interview history endpoint to view past evaluations.'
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
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Interview — ${selected?.associateName || ''}`}
        footer={<Button onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected && (
          <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
            <div className="admin-detail-grid">
              <div>
                <div className="admin-detail-label">Date</div>
                <div className="admin-detail-value">{selected.interviewDate || '—'}</div>
              </div>
              <div>
                <div className="admin-detail-label">Type</div>
                <div className="admin-detail-value">{selected.interviewType || '—'}</div>
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Trainer Feedback</div>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)' }}>
                {selected.feedback || 'No feedback recorded.'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
