import { useCallback, useEffect, useState } from 'react';
import { FolderKanban, Plus, RefreshCw, Search, X } from 'lucide-react';
import { projectApi } from '../api/project.api';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { SkeletonCard } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { AlertBanner } from '../components/common/AlertBanner';
import { ProjectCard } from '../components/projects/ProjectCard';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { PROJECT_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('updated');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (sort && sort !== 'updated') params.sort = sort;
      const data = await projectApi.getProjects(params);
      setProjects(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load projects'));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, debouncedSearch, sort]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleCreateProject = async (payload) => {
    const created = await projectApi.createProject(payload);
    setProjects((prev) => [created, ...prev]);
    setSuccessMessage(`Project "${created.name}" (${created.key}) created.`);
  };

  const hasFilters = Boolean(search || statusFilter || sort !== 'updated');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Projects</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage software projects, issue progress, and team permissions.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or key..."
            aria-label="Search projects"
            className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
          <div className="sm:w-40">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: 'All statuses' },
                { value: PROJECT_STATUSES.ACTIVE, label: 'Active' },
                { value: PROJECT_STATUSES.ARCHIVED, label: 'Archived' },
              ]}
            />
          </div>

          <div className="sm:w-44">
            <Select
              aria-label="Sort projects"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={[
                { value: 'updated', label: 'Recently updated' },
                { value: 'newest', label: 'Newest created' },
                { value: 'name_asc', label: 'Name (A–Z)' },
              ]}
            />
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('');
              setSort('updated');
            }}
            className="inline-flex items-center gap-1 self-start text-xs font-medium text-[var(--text-muted)] hover:text-violet-500 sm:self-center"
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      <AlertBanner
        tone="success"
        message={successMessage}
        onDismiss={() => setSuccessMessage('')}
      />

      {error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300 sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={fetchProjects}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-label="Loading projects"
        >
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={
            hasFilters
              ? 'Try clearing your search or filters.'
              : 'Create your first project to start organizing issues and teammates.'
          }
          action={
            !hasFilters && (
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Project
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      <ProjectFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateProject}
      />
    </div>
  );
};
