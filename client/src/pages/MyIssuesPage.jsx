import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { issueApi } from '../api/issue.api';
import { useDebounce } from '../hooks/useDebounce';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { SkeletonTable } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { AlertBanner } from '../components/common/AlertBanner';
import { IssueFilters } from '../components/issues/IssueFilters';
import { IssueTable } from '../components/issues/IssueTable';
import { getErrorMessage } from '../utils/formatters';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  priority: '',
  type: '',
  assignee: '',
  sort: 'newest',
};

export const MyIssuesPage = () => {
  const [issues, setIssues] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const debouncedSearch = useDebounce(filters.search, 250);

  const loadMyIssues = useCallback(async () => {
    setIsLoading(true);
    setError('');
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

      const result = await issueApi.getMyIssues(params);
      setIssues(result.issues || []);
      setMeta(result.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load your assigned issues'));
    } finally {
      setIsLoading(false);
    }
  }, [page, filters.sort, filters.status, filters.priority, filters.type, debouncedSearch]);

  useEffect(() => {
    loadMyIssues();
  }, [loadMyIssues]);

  const handleStatusChange = async (issueId, status) => {
    setError('');
    setFeedback('');
    try {
      const updated = await issueApi.updateIssue(issueId, { status });
      setIssues((prev) => prev.map((item) => (item.id === issueId ? updated : item)));
      setFeedback(`Updated ${updated.issueKey} status.`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update issue status'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            My Issues
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            All issues currently assigned to you across active and archived projects.
          </p>
        </div>
        <Badge tone="indigo">{meta.total ?? issues.length} assigned</Badge>
      </div>

      <IssueFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setPage(1);
        }}
        showAssigneeFilter={false}
      />

      <AlertBanner tone="success" message={feedback} onDismiss={() => setFeedback('')} />

      {error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300 sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadMyIssues}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <SkeletonTable rows={5} />
      ) : issues.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No assigned issues"
          description="You have no issues matching the current filters."
        />
      ) : (
        <IssueTable issues={issues} onStatusChange={handleStatusChange} showProject />
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-sm text-[var(--text-secondary)]">
          <span>
            Page {meta.page} of {meta.totalPages}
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
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
