import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Pencil, Trash2 } from 'lucide-react';
import { issueApi } from '../api/issue.api';
import { projectApi } from '../api/project.api';
import { useAuth } from '../hooks/useAuth';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { Spinner } from '../components/common/Spinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { IssuePriorityBadge, IssueStatusBadge, IssueTypeBadge } from '../components/issues/IssueBadges';
import { IssueFormModal } from '../components/issues/IssueFormModal';
import {
  ISSUE_PRIORITY_OPTIONS,
  ISSUE_STATUS_OPTIONS,
  PROJECT_ROLES,
  SYSTEM_ROLES,
} from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

export const IssueDetailPage = () => {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const issueData = await issueApi.getIssueById(issueId);
      setIssue(issueData);

      if (issueData?.project?.id) {
        const projectData = await projectApi.getProjectById(issueData.project.id);
        setProject(projectData);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load issue'));
    } finally {
      setIsLoading(false);
    }
  }, [issueId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickUpdate = async (patch) => {
    setError('');
    try {
      const updated = await issueApi.updateIssue(issueId, patch);
      setIssue(updated);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update issue'));
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const targetProjectId = issue?.project?.id;
      await issueApi.deleteIssue(issueId);
      navigate(targetProjectId ? `/projects/${targetProjectId}` : '/issues', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete issue'));
      setIsDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <Spinner label="Loading issue details..." />;
  }

  if (error && !issue) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  const canDelete =
    user?.role === SYSTEM_ROLES.ADMIN ||
    project?.currentUserRole === PROJECT_ROLES.OWNER ||
    project?.currentUserRole === PROJECT_ROLES.LEAD ||
    issue?.reporter?.id === user?.id;

  const members = project?.members || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={issue.project?.id ? `/projects/${issue.project.id}` : '/projects'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {issue.project?.name || 'Project'}
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setIsEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
          {canDelete && (
            <Button variant="danger" size="sm" onClick={() => setIsDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700">
              {issue.issueKey}
            </span>
            <IssueTypeBadge type={issue.type} />
            <IssueStatusBadge status={issue.status} />
            <IssuePriorityBadge priority={issue.priority} />
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900">{issue.title}</h1>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-semibold text-slate-700">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
              {issue.description || 'No description provided.'}
            </p>
          </div>
        </div>

        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
            Issue Details
          </h2>

          <Select
            label="Status"
            name="status"
            value={issue.status}
            onChange={(e) => handleQuickUpdate({ status: e.target.value })}
            options={ISSUE_STATUS_OPTIONS}
          />

          <Select
            label="Priority"
            name="priority"
            value={issue.priority}
            onChange={(e) => handleQuickUpdate({ priority: e.target.value })}
            options={ISSUE_PRIORITY_OPTIONS}
          />

          <Select
            label="Assignee"
            name="assignee"
            value={issue.assignee?.id || ''}
            onChange={(e) => handleQuickUpdate({ assignee: e.target.value || null })}
            options={[
              { value: '', label: 'Unassigned' },
              ...members.map((m) => ({
                value: m.user.id,
                label: `${m.user.name} (${m.role})`,
              })),
            ]}
          />

          <div className="space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Reporter</span>
              <div className="flex items-center gap-2">
                <Avatar name={issue.reporter?.name} size="sm" />
                <span className="font-medium text-slate-800">{issue.reporter?.name}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">Due date</span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatDate(issue.dueDate)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">Created</span>
              <span className="text-slate-700">{formatDate(issue.createdAt)}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">Updated</span>
              <span className="text-slate-700">{formatDate(issue.updatedAt)}</span>
            </div>
          </div>
        </aside>
      </div>

      <IssueFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleQuickUpdate}
        members={members}
        initialIssue={issue}
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete issue"
        message={`Are you sure you want to delete ${issue.issueKey} ("${issue.title}")?`}
        confirmLabel="Delete issue"
        isLoading={isDeleting}
      />
    </div>
  );
};
