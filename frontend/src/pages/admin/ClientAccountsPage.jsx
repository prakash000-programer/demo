import { useCallback, useEffect, useState } from 'react';
import { Edit3, Eye, Plus, Power, Wrench } from 'lucide-react';
import { AccountForm } from '../../components/admin/AccountForm';
import { SkillRequirementEditor } from '../../components/admin/SkillRequirementEditor';
import {
  Alert,
  Badge,
  Button,
  ConfirmationDialog,
  DataTable,
  ErrorState,
  Modal,
  Pagination,
  SearchFilterBar,
  StatusBadge,
  Toast,
} from '../../components/common';
import { PageHeader } from '../../components/layout';
import { accountService, isAdminResourceConfigured } from '../../services';
import { PROFICIENCY_LEVELS, ROUTES } from '../../utils/constants';
import '../../components/admin/admin.css';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

function getProficiencyLabel(level) {
  const match = PROFICIENCY_LEVELS.find((item) => item.value === Number(level));
  return match ? `${match.value} — ${match.label}` : String(level);
}

export function ClientAccountsPage() {
  const isConfigured = isAdminResourceConfigured('accounts');

  const [accounts, setAccounts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [detailsAccount, setDetailsAccount] = useState(null);

  const [skillAccount, setSkillAccount] = useState(null);
  const [skillDraft, setSkillDraft] = useState([]);
  const [skillSaving, setSkillSaving] = useState(false);
  const [skillError, setSkillError] = useState(null);

  const [statusToggleTarget, setStatusToggleTarget] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [toast, setToast] = useState(null);

  const loadAccounts = useCallback(async () => {
    if (!isConfigured) {
      setAccounts([]);
      setLoadError(null);
      return;
    }

    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await accountService.list({
        search: search.trim(),
        status: statusFilter,
        page,
      });
      const items = Array.isArray(response) ? response : response?.items || [];
      setAccounts(items);
      setTotalPages(response?.totalPages || 1);
      setTotalItems(response?.totalItems ?? items.length);
    } catch (error) {
      setLoadError(error.message || 'Failed to load client accounts.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, search, statusFilter, page]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleOpenCreate = () => {
    setEditingAccount(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (account) => {
    setEditingAccount(account);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSaveAccount = async (payload) => {
    setFormSubmitting(true);
    setFormError(null);
    try {
      if (editingAccount) {
        await accountService.update(editingAccount.id, payload);
        setToast({ variant: 'success', title: 'Account updated', message: `${payload.name} was updated.` });
      } else {
        await accountService.create(payload);
        setToast({ variant: 'success', title: 'Account created', message: `${payload.name} was created.` });
      }
      setIsFormOpen(false);
      await loadAccounts();
    } catch (error) {
      setFormError(error.message || 'Unable to save client account.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleOpenSkills = async (account) => {
    setSkillAccount(account);
    setSkillError(null);
    setSkillDraft(Array.isArray(account.skills) ? account.skills : []);

    if (isConfigured) {
      try {
        const res = await accountService.getSkills(account.id);
        setSkillDraft(Array.isArray(res) ? res : res?.skills || []);
      } catch (error) {
        setSkillError(error.message || 'Could not load existing skill requirements.');
      }
    }
  };

  const handleSaveSkills = async (skills) => {
    if (!skillAccount) return;
    setSkillSaving(true);
    setSkillError(null);
    try {
      await accountService.saveSkills(skillAccount.id, skills);
      setToast({
        variant: 'success',
        title: 'Skill configuration saved',
        message: `Updated requirements for ${skillAccount.name}.`,
      });
      setSkillAccount(null);
      await loadAccounts();
    } catch (error) {
      setSkillError(error.message || 'Could not save skill requirements.');
    } finally {
      setSkillSaving(false);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusToggleTarget) return;
    const nextStatus = statusToggleTarget.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setStatusUpdating(true);
    try {
      await accountService.updateStatus(statusToggleTarget.id, nextStatus);
      setToast({
        variant: 'success',
        title: 'Status updated',
        message: `${statusToggleTarget.name} is now ${nextStatus}.`,
      });
      setStatusToggleTarget(null);
      await loadAccounts();
    } catch (error) {
      setToast({
        variant: 'error',
        title: 'Status update failed',
        message: error.message || 'Unable to change account status.',
      });
    } finally {
      setStatusUpdating(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Account Name' },
    { key: 'code', label: 'Code' },
    {
      key: 'description',
      label: 'Description',
      render: (row) => row.description || '—',
    },
    {
      key: 'requiredSkillsCount',
      label: 'Required Skills',
      render: (row) => row.requiredSkillsCount ?? row.skills?.length ?? '—',
    },
    {
      key: 'associatesCount',
      label: 'Associates',
      render: (row) => row.associatesCount ?? '—',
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
        title="Client Accounts"
        description="Manage client accounts, status, and account-specific technical skill requirements."
        breadcrumbs={[
          { label: 'Admin', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Client Accounts' },
        ]}
        actions={
          <Button leftIcon={<Plus size={16} />} onClick={handleOpenCreate}>
            Create Account
          </Button>
        }
      />

      {!isConfigured && (
        <Alert variant="info" title="Client account API pending">
          Configure <code>VITE_ADMIN_ACCOUNTS_PATH</code> in <code>.env</code> once the backend
          contract is published. You can still inspect the Create Account form and Skill
          Configuration editor UI.
        </Alert>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by account name or code..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: STATUS_FILTER_OPTIONS,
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

      {loadError ? (
        <ErrorState description={loadError} onRetry={loadAccounts} />
      ) : (
        <>
          <DataTable
            caption="Client accounts table"
            columns={columns}
            rows={accounts}
            isLoading={isLoading}
            emptyTitle={
              isConfigured
                ? 'No client accounts match your filters'
                : 'No client account data loaded'
            }
            emptyDescription={
              isConfigured
                ? 'Adjust your search or status filter, or create a new client account.'
                : 'Connect the backend accounts API to view and manage live client accounts.'
            }
            renderActions={(row) => (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`View ${row.name}`}
                  leftIcon={<Eye size={14} />}
                  onClick={() => setDetailsAccount(row)}
                >
                  Details
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Configure skills for ${row.name}`}
                  leftIcon={<Wrench size={14} />}
                  onClick={() => handleOpenSkills(row)}
                >
                  Skills
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${row.name}`}
                  leftIcon={<Edit3 size={14} />}
                  onClick={() => handleOpenEdit(row)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Toggle status for ${row.name}`}
                  leftIcon={<Power size={14} />}
                  onClick={() => setStatusToggleTarget(row)}
                >
                  {row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </Button>
              </>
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

      {/* Create / Edit Account Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={formSubmitting ? undefined : () => setIsFormOpen(false)}
        title={editingAccount ? 'Edit Client Account' : 'Create Client Account'}
        size="lg"
      >
        <AccountForm
          initialValues={editingAccount}
          isSubmitting={formSubmitting}
          apiError={formError}
          onSubmit={handleSaveAccount}
          onCancel={() => setIsFormOpen(false)}
        />
      </Modal>

      {/* Account Details Modal */}
      <Modal
        isOpen={Boolean(detailsAccount)}
        onClose={() => setDetailsAccount(null)}
        title={detailsAccount?.name || 'Account Details'}
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                const target = detailsAccount;
                setDetailsAccount(null);
                handleOpenSkills(target);
              }}
            >
              Configure Skills
            </Button>
            <Button onClick={() => setDetailsAccount(null)}>Close</Button>
          </>
        }
      >
        {detailsAccount && (
          <div className="section-stack" style={{ gap: 'var(--space-5)' }}>
            <div className="admin-detail-grid">
              <div>
                <div className="admin-detail-label">Account Code</div>
                <div className="admin-detail-value">{detailsAccount.code || '—'}</div>
              </div>
              <div>
                <div className="admin-detail-label">Status</div>
                <div className="admin-detail-value">
                  <StatusBadge
                    status={detailsAccount.status === 'ACTIVE' ? 'ACTIVE' : 'INCOMPLETE'}
                    label={detailsAccount.status || 'Unknown'}
                  />
                </div>
              </div>
              <div>
                <div className="admin-detail-label">Assigned Associates</div>
                <div className="admin-detail-value">
                  {detailsAccount.associatesCount ?? '—'}
                </div>
              </div>
              <div>
                <div className="admin-detail-label">Pass Mark</div>
                <div className="admin-detail-value">
                  {detailsAccount.passMark != null ? `${detailsAccount.passMark}%` : '—'}
                </div>
              </div>
            </div>

            <div>
              <div className="admin-detail-label">Description</div>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)' }}>
                {detailsAccount.description || 'No description provided.'}
              </p>
            </div>

            <div>
              <div className="admin-detail-label" style={{ marginBottom: 'var(--space-2)' }}>
                Required Skills
              </div>
              {detailsAccount.skills?.length ? (
                <div className="skill-editor-list">
                  {detailsAccount.skills.map((skill) => (
                    <div
                      key={skill.id || skill.skillName}
                      className="skill-editor-row"
                      style={{ gridTemplateColumns: '1fr auto' }}
                    >
                      <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                        {skill.skillName}{' '}
                        {skill.isCritical && <Badge variant="danger">Critical</Badge>}
                      </span>
                      <Badge variant="info">{getProficiencyLabel(skill.requiredLevel)}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                  No skill requirements returned for this account.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Account Skill Configuration Modal */}
      <Modal
        isOpen={Boolean(skillAccount)}
        onClose={skillSaving ? undefined : () => setSkillAccount(null)}
        title={`Skill Requirements — ${skillAccount?.name || ''}`}
        size="lg"
      >
        <SkillRequirementEditor
          skills={skillDraft}
          onChange={setSkillDraft}
          onSave={handleSaveSkills}
          isSaving={skillSaving}
          apiError={skillError}
        />
      </Modal>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(statusToggleTarget)}
        title={
          statusToggleTarget?.status === 'ACTIVE'
            ? 'Deactivate Account'
            : 'Activate Account'
        }
        message={`Are you sure you want to ${
          statusToggleTarget?.status === 'ACTIVE' ? 'deactivate' : 'activate'
        } "${statusToggleTarget?.name || ''}"?`}
        confirmLabel={
          statusToggleTarget?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'
        }
        variant={statusToggleTarget?.status === 'ACTIVE' ? 'danger' : 'primary'}
        isLoading={statusUpdating}
        onConfirm={handleConfirmStatusToggle}
        onClose={() => setStatusToggleTarget(null)}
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
