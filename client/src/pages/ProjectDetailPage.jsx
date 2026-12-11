import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bug, Columns3, List, Pencil, Plus, Trash2 } from 'lucide-react';
import { projectApi } from '../api/project.api';
import { issueApi } from '../api/issue.api';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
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
  }, [projectId, page, filters.sort, filters.status, filters.priority, filters.type, filters.assignee, debouncedSearch]);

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
  };

  const handleStatusChange = async (issueId, status) => {
    try {
      const updated = await issueApi.updateIssue(issueId, { status });
      setIssues((prev) => prev.map((item) => (item.id === issueId ? updated : item)));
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
    return <Spinner label="Loading project details..." />;
  }

  if (error && !project) {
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

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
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

            <h1 className="mt-3 text-2xl font-bold text-slate-900">{project.name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {project.description || 'No project description provided.'}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              Owner: {project.owner?.name} · Created {formatDate(project.createdAt)}
            </p>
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
      </div>

      {/* Issues Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Issues ({issuesMeta.total ?? issues.length})
            </h2>
            <p className="text-sm text-slate-500">
              Track bugs, tasks, and feature work inside {project.name}.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'list'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'board'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:text-slate-900'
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

        {issuesError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {issuesError}
          </div>
        )}

        {issuesLoading ? (
          <Spinner label="Loading issues..." />
        ) : issues.length === 0 ? (
          <EmptyState
            icon={Bug}
            title="No issues found"
            description={
              filters.search || filters.status || filters.priority || filters.type || filters.assignee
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
          <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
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
