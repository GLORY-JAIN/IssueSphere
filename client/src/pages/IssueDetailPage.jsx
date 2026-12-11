import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, FolderKanban, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { issueApi } from '../api/issue.api';
import { projectApi } from '../api/project.api';
import { useAuth } from '../hooks/useAuth';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { SkeletonCard, SkeletonList } from '../components/common/Skeleton';
import { AlertBanner } from '../components/common/AlertBanner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  IssuePriorityBadge,
  IssueStatusBadge,
  IssueTypeBadge,
} from '../components/issues/IssueBadges';
import { IssueFormModal } from '../components/issues/IssueFormModal';
import {
  ISSUE_PRIORITY_OPTIONS,
  ISSUE_STATUS_OPTIONS,
  PROJECT_ROLES,
  SYSTEM_ROLES,
} from '../utils/constants';
import { formatDate, getErrorMessage, isIssueOverdue } from '../utils/formatters';

export const IssueDetailPage = () => {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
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
    setFeedback('');
    try {
      const updated = await issueApi.updateIssue(issueId, patch);
      setIssue(updated);
      setFeedback(`Updated ${updated.issueKey}.`);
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
    return (
      <div className="space-y-6" role="status" aria-label="Loading issue details">
        <SkeletonCard />
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (error && !issue) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <AlertBanner tone="error" message={error} />
        <Button variant="secondary" size="sm" onClick={loadData}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const canDelete =
    user?.role === SYSTEM_ROLES.ADMIN ||
    project?.currentUserRole === PROJECT_ROLES.OWNER ||
    project?.currentUserRole === PROJECT_ROLES.LEAD ||
    issue?.reporter?.id === user?.id;

  const members = project?.members || [];
  const overdue = isIssueOverdue(issue);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={issue.project?.id ? `/projects/${issue.project.id}` : '/projects'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition hover:text-violet-500"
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

      <AlertBanner tone="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner tone="success" message={feedback} onDismiss={() => setFeedback('')} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-xs font-semibold text-violet-600 dark:text-violet-300">
              {issue.issueKey}
            </span>
            <IssueTypeBadge type={issue.type} />
            <IssueStatusBadge status={issue.status} />
            <IssuePriorityBadge priority={issue.priority} />
            {overdue && <Badge tone="red">Overdue</Badge>}
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {issue.title}
          </h1>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Description</h2>
            <div className="mt-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
                {issue.description || 'No description provided.'}
              </p>
            </div>
          </div>
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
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

          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4 text-sm">
            {issue.project && (
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Project</span>
                <Link
                  to={`/projects/${issue.project.id}`}
                  className="inline-flex items-center gap-1.5 font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
                >
                  <FolderKanban className="h-3.5 w-3.5" />
                  {issue.project.name}
                </Link>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Reporter</span>
              <div className="flex items-center gap-2">
                <Avatar name={issue.reporter?.name} size="sm" />
                <span className="font-medium text-[var(--text-primary)]">
                  {issue.reporter?.name}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Due date</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  overdue
                    ? 'font-medium text-rose-500 dark:text-rose-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(issue.dueDate)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Created</span>
              <span className="text-[var(--text-secondary)]">{formatDate(issue.createdAt)}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Updated</span>
              <span className="text-[var(--text-secondary)]">{formatDate(issue.updatedAt)}</span>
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
