import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bug, Columns3, List, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { projectApi } from '../api/project.api';
import { issueApi } from '../api/issue.api';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { AvatarStack } from '../components/common/AvatarStack';
import { SkeletonCard, SkeletonList, SkeletonTable } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { AlertBanner } from '../components/common/AlertBanner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { ProjectMembersPanel } from '../components/projects/ProjectMembersPanel';
import { IssueFilters } from '../components/issues/IssueFilters';
import { IssueTable } from '../components/issues/IssueTable';
import { IssueBoard } from '../components/issues/IssueBoard';
import { IssueFormModal } from '../components/issues/IssueFormModal';
import {
  PROJECT_ROLES,
  PROJECT_ROLE_LABELS,
  PROJECT_STATUSES,
  SYSTEM_ROLES,
} from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  priority: '',
  type: '',
  assignee: '',
  sort: 'newest',
};

export const ProjectDetailPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [issues, setIssues] = useState([]);
  const [issuesMeta, setIssuesMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [issuesLoading, setIssuesLoading] = useState(true);
  const [issuesError, setIssuesError] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState('list');
  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);

  const debouncedSearch = useDebounce(filters.search, 250);

  const loadProject = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await projectApi.getProjectById(projectId);
      setProject(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load project'));
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const loadIssues = useCallback(async () => {
    setIssuesLoading(true);
    setIssuesError('');
    try {
      const params = {
        page,
        limit: 20,
        sort: filters.sort || 'newest',
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.type) params.type = filters.type;
      if (filters.assignee) params.assignee = filters.assignee;

      const result = await issueApi.getProjectIssues(projectId, params);
      setIssues(result.issues || []);
      setIssuesMeta(result.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setIssuesError(getErrorMessage(err, 'Failed to load issues'));
    } finally {
      setIssuesLoading(false);
    }
  }, [
    projectId,
    page,
    filters.sort,
    filters.status,
    filters.priority,
    filters.type,
    filters.assignee,
    debouncedSearch,
  ]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (project) {
      loadIssues();
    }
  }, [project, loadIssues]);

  const isAdmin = user?.role === SYSTEM_ROLES.ADMIN;
  const actorRole = project?.currentUserRole;
  const canManage =
    isAdmin || actorRole === PROJECT_ROLES.OWNER || actorRole === PROJECT_ROLES.LEAD;
  const canDelete = isAdmin || actorRole === PROJECT_ROLES.OWNER;
  const isArchived = project?.status === PROJECT_STATUSES.ARCHIVED;

  const handleUpdate = async (payload) => {
    const updated = await projectApi.updateProject(projectId, payload);
    setProject(updated);
    setFeedback('Project details updated.');
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await projectApi.deleteProject(projectId);
      navigate('/projects', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete project'));
      setIsDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddMember = async (payload) => {
    const updated = await projectApi.addMember(projectId, payload);
    setProject(updated);
  };

  const handleRemoveMember = async (userId) => {
    const updated = await projectApi.removeMember(projectId, userId);
    setProject(updated);
  };

  const handleCreateIssue = async (payload) => {
    const created = await issueApi.createIssue(projectId, payload);
    setIssues((prev) => [created, ...prev]);
    setIssuesMeta((prev) => ({ ...prev, total: (prev.total || 0) + 1 }));
    setFeedback(`Created issue ${created.issueKey}.`);
    // Refresh project stats silently if available
    projectApi.getProjectById(projectId).then(setProject).catch(() => {});
  };

  const handleStatusChange = async (issueId, status) => {
    setIssuesError('');
    try {
      const updated = await issueApi.updateIssue(issueId, { status });
      setIssues((prev) => prev.map((item) => (item.id === issueId ? updated : item)));
      setFeedback(`Updated ${updated.issueKey} status.`);
      projectApi.getProjectById(projectId).then(setProject).catch(() => {});
    } catch (err) {
      setIssuesError(getErrorMessage(err, 'Failed to update issue status'));
    }
  };

  const handleFiltersChange = (nextFilters) => {
    setFilters(nextFilters);
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading project details">
        <SkeletonCard />
        <SkeletonList rows={5} />
      </div>
    );
  }

  if (error && !project) {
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
        <Button variant="secondary" size="sm" onClick={loadProject}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const stats = project.issueStats;
  const completionPct =
    stats && stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition hover:text-violet-500"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      <AlertBanner tone="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner tone="success" message={feedback} onDismiss={() => setFeedback('')} />

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-xs font-semibold text-violet-600 dark:text-violet-300">
                {project.key}
              </span>
              <Badge tone={!isArchived ? 'emerald' : 'slate'}>
                {!isArchived ? 'Active' : 'Archived'}
              </Badge>
              {actorRole && (
                <Badge tone="indigo">
                  Your role: {PROJECT_ROLE_LABELS[actorRole] || actorRole}
                </Badge>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {project.name}
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-secondary)]">
              {project.description || 'No project description provided.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
              <span>Owner: {project.owner?.name}</span>
              <span>Created {formatDate(project.createdAt)}</span>
              <div className="flex items-center gap-2">
                <AvatarStack members={project.members || []} maxVisible={4} />
                <span>{project.members?.length || 1} members</span>
              </div>
            </div>
          </div>

          {(canManage || canDelete) && (
            <div className="flex shrink-0 items-center gap-2">
              {canManage && (
                <Button variant="secondary" size="sm" onClick={() => setIsEditOpen(true)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              )}
              {canDelete && (
                <Button variant="danger" size="sm" onClick={() => setIsDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>

        {stats && (
          <div className="mt-6 grid gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2 lg:grid-cols-6">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase">Total</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {stats.total}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase">To Do</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {stats.todo}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-cyan-600 uppercase dark:text-cyan-400">
                In Progress
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {stats.inProgress}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-amber-600 uppercase dark:text-amber-400">
                In Review
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {stats.inReview}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-emerald-600 uppercase dark:text-emerald-400">
                Done
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {stats.done}
              </p>
            </div>
            <div className="flex flex-col justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Completion</span>
                <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {completionPct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Issues Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Issues ({issuesMeta.total ?? issues.length})
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Track bugs, tasks, and feature work inside {project.name}.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'list'
                    ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'board'
                    ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Board
              </button>
            </div>

            {!isArchived && (
              <Button size="sm" onClick={() => setIsCreateIssueOpen(true)}>
                <Plus className="h-4 w-4" />
                New Issue
              </Button>
            )}
          </div>
        </div>

        <IssueFilters
          filters={filters}
          onChange={handleFiltersChange}
          onReset={handleResetFilters}
          members={project.members || []}
        />

        <AlertBanner
          tone="error"
          message={issuesError}
          onDismiss={() => setIssuesError('')}
        />

        {issuesLoading ? (
          <SkeletonTable rows={4} />
        ) : issues.length === 0 ? (
          <EmptyState
            icon={Bug}
            title="No issues found"
            description={
              filters.search ||
              filters.status ||
              filters.priority ||
              filters.type ||
              filters.assignee
                ? 'Try adjusting your filters or search query.'
                : 'Create the first issue to start tracking work for this project.'
            }
            action={
              !isArchived &&
              !filters.search &&
              !filters.status && (
                <Button size="sm" onClick={() => setIsCreateIssueOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Issue
                </Button>
              )
            }
          />
        ) : viewMode === 'board' ? (
          <IssueBoard issues={issues} onStatusChange={handleStatusChange} />
        ) : (
          <IssueTable issues={issues} onStatusChange={handleStatusChange} />
        )}

        {issuesMeta.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-sm text-[var(--text-secondary)]">
            <span>
              Page {issuesMeta.page} of {issuesMeta.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= issuesMeta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      <ProjectMembersPanel
        project={project}
        canManage={canManage}
        actorRole={actorRole}
        isAdmin={isAdmin}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
      />

      <ProjectFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdate}
        initialProject={project}
      />

      <IssueFormModal
        isOpen={isCreateIssueOpen}
        onClose={() => setIsCreateIssueOpen(false)}
        onSubmit={handleCreateIssue}
        members={project.members || []}
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete project"
        message={`Are you sure you want to delete "${project.name}" (${project.key}) and all of its issues? This action cannot be undone.`}
        confirmLabel="Delete project"
        isLoading={isDeleting}
      />
    </div>
  );
};
