import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { PROJECT_STATUSES } from '../../utils/constants';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters';

export const ProjectFormModal = ({ isOpen, onClose, onSubmit, initialProject = null }) => {
  const isEditing = Boolean(initialProject);

  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    status: PROJECT_STATUSES.ACTIVE,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({
        name: initialProject?.name || '',
        key: initialProject?.key || '',
        description: initialProject?.description || '',
        status: initialProject?.status || PROJECT_STATUSES.ACTIVE,
      });
      setFieldErrors({});
      setServerError('');
    }
  }, [isOpen, initialProject]);

  const validate = () => {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = 'Project name must be at least 2 characters';
    }
    if (!isEditing && !/^[A-Z][A-Z0-9]{1,5}$/.test(form.key.trim().toUpperCase())) {
      errors.key = 'Key must be 2–6 uppercase letters/numbers starting with a letter';
    }
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'key' ? value.toUpperCase() : value,
    }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      const payload = isEditing
        ? {
            name: form.name.trim(),
            description: form.description.trim(),
            status: form.status,
          }
        : {
            name: form.name.trim(),
            key: form.key.trim().toUpperCase(),
            description: form.description.trim(),
          };

      await onSubmit(payload);
      onClose();
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setServerError(getErrorMessage(error, 'Failed to save project'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit project' : 'Create new project'}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <Input
          name="name"
          label="Project name"
          placeholder="e.g. IssueSphere Core"
          value={form.name}
          onChange={handleChange}
          error={fieldErrors.name}
        />

        {!isEditing && (
          <Input
            name="key"
            label="Project key"
            placeholder="e.g. ISS"
            maxLength={6}
            value={form.key}
            onChange={handleChange}
            error={fieldErrors.key}
          />
        )}

        <div className="space-y-1">
          <label htmlFor="project-description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="project-description"
            name="description"
            rows={3}
            placeholder="Brief overview of goals and scope"
            value={form.description}
            onChange={handleChange}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          {fieldErrors.description && (
            <p className="text-xs text-red-600">{fieldErrors.description}</p>
          )}
        </div>

        {isEditing && (
          <Select
            name="status"
            label="Project status"
            value={form.status}
            onChange={handleChange}
            options={[
              { value: PROJECT_STATUSES.ACTIVE, label: 'Active' },
              { value: PROJECT_STATUSES.ARCHIVED, label: 'Archived' },
            ]}
          />
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
