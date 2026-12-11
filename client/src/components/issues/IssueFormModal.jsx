import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import {
  ISSUE_PRIORITIES,
  ISSUE_PRIORITY_OPTIONS,
  ISSUE_STATUSES,
  ISSUE_STATUS_OPTIONS,
  ISSUE_TYPES,
  ISSUE_TYPE_OPTIONS,
} from '../../utils/constants';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters';

export const IssueFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  members = [],
  initialIssue = null,
}) => {
  const isEditing = Boolean(initialIssue);

  const [form, setForm] = useState({
    title: '',
    description: '',
    type: ISSUE_TYPES.TASK,
    status: ISSUE_STATUSES.TODO,
    priority: ISSUE_PRIORITIES.MEDIUM,
    assignee: '',
    dueDate: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({
        title: initialIssue?.title || '',
        description: initialIssue?.description || '',
        type: initialIssue?.type || ISSUE_TYPES.TASK,
        status: initialIssue?.status || ISSUE_STATUSES.TODO,
        priority: initialIssue?.priority || ISSUE_PRIORITIES.MEDIUM,
        assignee: initialIssue?.assignee?.id || '',
        dueDate: initialIssue?.dueDate ? String(initialIssue.dueDate).slice(0, 10) : '',
      });
      setFieldErrors({});
      setServerError('');
    }
  }, [isOpen, initialIssue]);

  const validate = () => {
    const errors = {};
    if (form.title.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters';
    }
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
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
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        type: form.type,
        status: form.status,
        priority: form.priority,
        assignee: form.assignee || null,
        dueDate: form.dueDate || null,
      });
      onClose();
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setServerError(getErrorMessage(error, 'Failed to save issue'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit ${initialIssue.issueKey}` : 'Create issue'}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <Input
          name="title"
          label="Title"
          placeholder="Short summary of the bug or task"
          value={form.title}
          onChange={handleChange}
          error={fieldErrors.title}
        />

        <div className="space-y-1">
          <label htmlFor="issue-description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="issue-description"
            name="description"
            rows={4}
            placeholder="Steps to reproduce, acceptance criteria, or context"
            value={form.description}
            onChange={handleChange}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          {fieldErrors.description && (
            <p className="text-xs text-red-600">{fieldErrors.description}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            name="type"
            label="Type"
            value={form.type}
            onChange={handleChange}
            options={ISSUE_TYPE_OPTIONS}
          />
          <Select
            name="status"
            label="Status"
            value={form.status}
            onChange={handleChange}
            options={ISSUE_STATUS_OPTIONS}
          />
          <Select
            name="priority"
            label="Priority"
            value={form.priority}
            onChange={handleChange}
            options={ISSUE_PRIORITY_OPTIONS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            name="assignee"
            label="Assignee"
            value={form.assignee}
            onChange={handleChange}
            error={fieldErrors.assignee}
            options={[
              { value: '', label: 'Unassigned' },
              ...members.map((m) => ({
                value: m.user.id,
                label: `${m.user.name} (${m.role})`,
              })),
            ]}
          />
          <Input
            name="dueDate"
            type="date"
            label="Due date"
            value={form.dueDate}
            onChange={handleChange}
            error={fieldErrors.dueDate}
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save changes' : 'Create issue'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
