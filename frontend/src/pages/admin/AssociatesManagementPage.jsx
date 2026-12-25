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
import { adminAssociateService, isAdminResourceConfigured } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const READINESS_FILTER_OPTIONS = [
  { value: '', label: 'All Readiness' },
  { value: 'READY', label: 'Ready' },
  { value: 'NEEDS_IMPROVEMENT', label: 'Needs Improvement' },
  { value: 'INCOMPLETE', label: 'Incomplete' },
];

export function AssociatesManagementPage() {
  const isConfigured = isAdminResourceConfigured('associates');

  const [associates, setAssociates] = useState([]);
  const [search, setSearch] = useState('');
  const [accountFilter, setAccountFilter] = useState('');
  const [readinessFilter, setReadinessFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedAssociate, setSelectedAssociate] = useState(null);

  const loadAssociates = useCallback(async () => {
    if (!isConfigured) {
      setAssociates([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await adminAssociateService.list({
        search: search.trim(),
        accountId: accountFilter,
        readinessStatus: readinessFilter,
        page,
      });
      const items = Array.isArray(response) ? response : response?.items || [];
      setAssociates(items);
      setTotalPages(response?.totalPages || 1);
      setTotalItems(response?.totalItems ?? items.length);
    } catch (err) {
      setError(err.message || 'Unable to load associates.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, accountFilter, readinessFilter, page]);

  useEffect(() => {
    loadAssociates();
  }, [loadAssociates]);

  const columns = [
    { key: 'name', label: 'Associate Name' },
    { key: 'email', label: 'Email' },
    {
      key: 'accountName',
      label: 'Client Account',
      render: (row) => row.accountName || 'Unassigned',
    },
    {
      key: 'assessmentScore',
      label: 'Assessment',
      render: (row) => (row.assessmentScore != null ? `${row.assessmentScore}%` : '—'),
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
        title="Associates"
        description="Administrative directory of associates, account assignments, skills, and readiness status."
        breadcrumbs={[
          { label: 'Admin', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Associates' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Associates API pending">
          Configure <code>VITE_ADMIN_ASSOCIATES_PATH</code> in <code>.env</code> once the
          backend contract is ready. Associate creation is intentionally omitted until a
          documented contract supports it.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by associate name or email..."
        filters={[
          {
            key: 'account',
            label: 'Client Account',
            value: accountFilter,
            options: [{ value: '', label: 'All Accounts' }],
            onChange: (val) => {
              setAccountFilter(val);
              setPage(1);
            },
          },
          {
            key: 'readiness',
            label: 'Readiness Status',
            value: readinessFilter,
            options: READINESS_FILTER_OPTIONS,
            onChange: (val) => {
              setReadinessFilter(val);
              setPage(1);
            },
          },
        ]}
        onReset={() => {
          setSearch('');
          setAccountFilter('');
          setReadinessFilter('');
          setPage(1);
        }}
      />

      {error ? (
        <ErrorState description={error} onRetry={loadAssociates} />
      ) : (
        <>
          <DataTable
            caption="Associates directory table"
            columns={columns}
            rows={associates}
            isLoading={isLoading}
            emptyTitle={
              isConfigured ? 'No associates found' : 'No associate data loaded'
            }
            emptyDescription={
              isConfigured
                ? 'Try adjusting your search or filters.'
                : 'Connect the backend associates endpoint to view live records.'
            }
            renderActions={(row) => (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Eye size={14} />}
                onClick={() => setSelectedAssociate(row)}
              >
                View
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
        isOpen={Boolean(selectedAssociate)}
        onClose={() => setSelectedAssociate(null)}
        title={selectedAssociate?.name || 'Associate Details'}
        size="lg"
        footer={<Button onClick={() => setSelectedAssociate(null)}>Close</Button>}
      >
        {selectedAssociate && (
          <div className="admin-detail-grid">
            <div>
              <div className="admin-detail-label">Email</div>
              <div className="admin-detail-value">{selectedAssociate.email || '—'}</div>
            </div>
            <div>
              <div className="admin-detail-label">Client Account</div>
              <div className="admin-detail-value">
                {selectedAssociate.accountName || 'Unassigned'}
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Assessment Score</div>
              <div className="admin-detail-value">
                {selectedAssociate.assessmentScore != null
                  ? `${selectedAssociate.assessmentScore}%`
                  : '—'}
              </div>
            </div>
            <div>
              <div className="admin-detail-label">Readiness Status</div>
              <div className="admin-detail-value">
                <StatusBadge status={selectedAssociate.readinessStatus || 'INCOMPLETE'} />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
