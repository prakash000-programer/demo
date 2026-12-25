import { useCallback, useEffect, useState } from 'react';
import { Edit3, Lock } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  LoadingIndicator,
  Toast,
} from '../../components/common';
import { ProgressBar } from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { useAuth } from '../../hooks/useAuth';
import {
  associateProfileService,
  isAssociateResourceConfigured,
} from '../../services';
import { ROUTES } from '../../utils/constants';
import '../../components/associate/associate.css';

export function AssociateProfilePage() {
  const { user } = useAuth();
  const isConfigured = isAssociateResourceConfigured('profile');

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const loadProfile = useCallback(async () => {
    if (!isConfigured) {
      setProfile(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await associateProfileService.getProfile();
      setProfile(response);
      setFullName(response?.fullName || response?.name || '');
      setPhone(response?.phone || '');
    } catch (err) {
      setError(err.message || 'Could not load your profile.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const activeName = profile?.fullName || profile?.name || user?.name || '—';
  const activeEmail = profile?.email || user?.email || '—';

  const handleStartEdit = () => {
    setFullName(profile?.fullName || profile?.name || user?.name || '');
    setPhone(profile?.phone || '');
    setFieldErrors({});
    setIsEditing(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (phone.trim() && !/^[+\d\s()-]{7,20}$/.test(phone.trim())) {
      nextErrors.phone = 'Enter a valid phone number.';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    setError(null);
    try {
      const updated = await associateProfileService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
      });
      setProfile(updated);
      setIsEditing(false);
      setToast({
        variant: 'success',
        title: 'Profile updated',
        message: 'Your personal profile changes were saved.',
      });
    } catch (err) {
      setError(err.message || 'Unable to update your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="section-stack">
      <PageHeader
        title="My Profile"
        description="View your associate profile and edit permitted personal details."
        breadcrumbs={[
          { label: 'Associate', to: ROUTES.ASSOCIATE.DASHBOARD },
          { label: 'My Profile' },
        ]}
        actions={
          !isEditing && (
            <Button
              variant="outline"
              leftIcon={<Edit3 size={15} />}
              onClick={handleStartEdit}
              disabled={!isConfigured}
            >
              Edit Profile
            </Button>
          )
        }
      />

      {!isConfigured && (
        <Alert variant="info" title="Profile API pending">
          Configure <code>VITE_ASSOCIATE_PROFILE_PATH</code> in <code>.env</code> once
          the backend contract is provided. Admin-controlled fields remain read-only.
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="Profile error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <LoadingIndicator label="Loading profile..." fullArea />
      ) : (
        <>
          {profile?.completionPercent != null && (
            <Card title="Profile Completion" subtitle="Provided by backend profile service">
              <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
                <ProgressBar
                  label="Completion"
                  value={profile.completionPercent}
                  variant={profile.completionPercent >= 100 ? 'success' : 'primary'}
                />
                {Array.isArray(profile.missingFields) && profile.missingFields.length > 0 && (
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                    Missing fields: {profile.missingFields.join(', ')}
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card
            title="Personal Information"
            subtitle="Editable details depend on backend permissions"
          >
            {isEditing ? (
              <form
                onSubmit={handleSave}
                className="section-stack"
                style={{ gap: 'var(--space-4)' }}
                noValidate
              >
                <div className="form-grid">
                  <Input
                    label="Full Name"
                    value={fullName}
                    error={fieldErrors.fullName}
                    required
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName) {
                        setFieldErrors((p) => ({ ...p, fullName: undefined }));
                      }
                    }}
                  />
                  <Input
                    label="Phone Number"
                    value={phone}
                    error={fieldErrors.phone}
                    placeholder="+1 555 0100"
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) {
                        setFieldErrors((p) => ({ ...p, phone: undefined }));
                      }
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                  <Button
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    disabled={isSaving}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={isSaving}>
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="profile-grid">
                <div>
                  <div className="profile-field-label">Full Name</div>
                  <div className="profile-field-value">{activeName}</div>
                </div>
                <div>
                  <div className="profile-field-label">Phone Number</div>
                  <div className="profile-field-value">{profile?.phone || '—'}</div>
                </div>
              </div>
            )}
          </Card>

          <Card
            title="Organization & Assignment Details"
            subtitle="Managed by Admin / Backend — read-only"
            headerAction={
              <Badge variant="neutral" icon={<Lock size={12} />}>
                Read-only
              </Badge>
            }
          >
            <div className="profile-grid">
              <div>
                <div className="profile-field-label">Email Address</div>
                <div className="profile-field-value">{activeEmail}</div>
              </div>
              <div>
                <div className="profile-field-label">Employee ID</div>
                <div className="profile-field-value">{profile?.employeeId || '—'}</div>
              </div>
              <div>
                <div className="profile-field-label">Department</div>
                <div className="profile-field-value">{profile?.department || '—'}</div>
              </div>
              <div>
                <div className="profile-field-label">Designation</div>
                <div className="profile-field-value">{profile?.designation || '—'}</div>
              </div>
              <div>
                <div className="profile-field-label">Assigned Client Account</div>
                <div className="profile-field-value">{profile?.accountName || 'Unassigned'}</div>
              </div>
              <div>
                <div className="profile-field-label">Joining Date</div>
                <div className="profile-field-value">{profile?.joiningDate || '—'}</div>
              </div>
            </div>
          </Card>
        </>
      )}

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
