import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed } from 'lucide-react';
import {
  Alert,
  DataTable,
  ErrorState,
  SearchFilterBar,
  StatusBadge,
} from '../../components/common';
import { StatCard } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { isAdminResourceConfigured, readinessService } from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'READY', label: 'Ready' },
  { value: 'NEEDS_IMPROVEMENT', label: 'Needs Improvement' },
  { value: 'INCOMPLETE', label: 'Incomplete' },
];

/**
 * Displays authoritative deployment readiness results returned by the backend.
 * Intentionally does NOT calculate readinessScore or override status client-side.
 */
export function ReadinessMonitoringPage() {
  const isConfigured = isAdminResourceConfigured('readiness');

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadReadiness = useCallback(async () => {
    if (!isConfigured) {
      setRecords([]);
      setSummary(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await readinessService.list({
        search: search.trim(),
        status: statusFilter,
      });
      const items = Array.isArray(response) ? response : response?.items || [];
      setRecords(items);
      setSummary(response?.summary || null);
    } catch (err) {
      setError(err.message || 'Unable to load readiness records.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, statusFilter]);

  useEffect(() => {
    loadReadiness();
  }, [loadReadiness]);

  const formatScore = (val) => (val != null ? `${val}%` : '—');

  const columns = [
    { key: 'associateName', label: 'Associate Name' },
    {
      key: 'accountName',
      label: 'Client Account',
      render: (row) => row.accountName || '—',
    },
    {
      key: 'assessmentScore',
      label: 'Assessment (70%)',
      render: (row) => formatScore(row.assessmentScore),
    },
    {
      key: 'interviewScore',
      label: 'Interview (30%)',
      render: (row) => formatScore(row.interviewScore),
    },
    {
      key: 'readinessScore',
      label: 'Readiness Score',
      render: (row) => (
        <strong style={{ color: 'var(--color-text-primary)' }}>
          {formatScore(row.readinessScore)}
        </strong>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status || 'INCOMPLETE'} />,
    },
  ];

  return (
    <div className="section-stack">
      <PageHeader
        title="Readiness Monitoring"
        description="Authoritative deployment readiness scores and statuses calculated by the backend."
        breadcrumbs={[
          { label: 'Admin', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Readiness Monitoring' },
        ]}
      />

      {!isConfigured && (
        <Alert variant="info" title="Readiness API pending">
          Configure <code>VITE_ADMIN_READINESS_PATH</code> in <code>.env</code> once the
          backend contract is ready. Scores and statuses are always sourced from the
          backend — never recalculated on the client.
        </Alert>
      )}

      <div className="admin-stats-grid">
        <StatCard
          label="Ready"
          value={summary?.readyCount ?? '—'}
          subtitle="Backend status: READY"
          icon={<CheckCircle2 size={18} />}
        />
        <StatCard
          label="Needs Improvement"
          value={summary?.needsImprovementCount ?? '—'}
          subtitle="Backend status: NEEDS_IMPROVEMENT"
          icon={<AlertTriangle size={18} />}
        />
        <StatCard
          label="Incomplete"
          value={summary?.incompleteCount ?? '—'}
          subtitle="Backend status: INCOMPLETE"
          icon={<CircleDashed size={18} />}
        />
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by associate or client account..."
        filters={[
          {
            key: 'status',
            label: 'Readiness Status',
            value: statusFilter,
            options: STATUS_FILTER_OPTIONS,
            onChange: setStatusFilter,
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
        }}
      />

      {error ? (
        <ErrorState description={error} onRetry={loadReadiness} />
      ) : (
        <DataTable
          caption="Deployment readiness monitoring table"
          columns={columns}
          rows={records}
          isLoading={isLoading}
          emptyTitle={
            isConfigured ? 'No readiness records found' : 'No readiness data loaded'
          }
          emptyDescription={
            isConfigured
              ? 'No records match your current search or filter.'
              : 'Connect the backend readiness endpoint to display authoritative readiness reports.'
          }
        />
      )}
    </div>
  );
}
