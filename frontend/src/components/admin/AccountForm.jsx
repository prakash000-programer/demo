import { useEffect, useState } from 'react';
import { Alert, Button, Input, Select, Textarea } from '../common';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

/**
 * Reusable create/edit client account form with required-field validation,
 * prepopulation, loading state, and unsaved-changes indicator.
 */
export function AccountForm({
  initialValues = null,
  isSubmitting = false,
  apiError = null,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(initialValues?.name || '');
  const [code, setCode] = useState(initialValues?.code || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [status, setStatus] = useState(initialValues?.status || 'ACTIVE');
  const [errors, setErrors] = useState({});
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setName(initialValues?.name || '');
    setCode(initialValues?.code || '');
    setDescription(initialValues?.description || '');
    setStatus(initialValues?.status || 'ACTIVE');
    setErrors({});
    setIsDirty(false);
  }, [initialValues]);

  const validate = () => {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Account name is required.';
    if (!code.trim()) nextErrors.code = 'Account code is required.';
    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit?.({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim(),
      status,
    });
  };

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="section-stack"
      style={{ gap: 'var(--space-4)' }}
      noValidate
    >
      {apiError && (
        <Alert variant="error" title="Could not save account">
          {apiError}
        </Alert>
      )}

      {isDirty && !apiError && (
        <Alert variant="warning">
          You have unsaved changes. Remember to save before closing.
        </Alert>
      )}

      <div className="form-grid">
        <Input
          label="Account Name"
          placeholder="e.g., Enterprise Banking Platform"
          value={name}
          error={errors.name}
          required
          onChange={(e) => {
            setName(e.target.value);
            markDirty();
            if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
          }}
        />
        <Input
          label="Account Code"
          placeholder="e.g., EBP-01"
          value={code}
          error={errors.code}
          required
          onChange={(e) => {
            setCode(e.target.value);
            markDirty();
            if (errors.code) setErrors((p) => ({ ...p, code: undefined }));
          }}
        />
      </div>

      <Select
        label="Status"
        value={status}
        options={STATUS_OPTIONS}
        onChange={(e) => {
          setStatus(e.target.value);
          markDirty();
        }}
      />

      <Textarea
        label="Description"
        placeholder="Describe the client account and deployment expectations..."
        value={description}
        onChange={(e) => {
          setDescription(e.target.value);
          markDirty();
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {initialValues ? 'Save Changes' : 'Create Account'}
        </Button>
      </div>
    </form>
  );
}
