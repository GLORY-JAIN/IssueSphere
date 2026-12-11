import { Search, X } from 'lucide-react';
import { Select } from '../common/Select';
import {
  ISSUE_PRIORITY_OPTIONS,
  ISSUE_STATUS_OPTIONS,
  ISSUE_TYPE_OPTIONS,
} from '../../utils/constants';

export const IssueFilters = ({
  filters,
  onChange,
  onReset,
  members = [],
  showAssigneeFilter = true,
}) => {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.priority ||
      filters.type ||
      filters.assignee ||
      (filters.sort && filters.sort !== 'newest')
  );

  const handleField = (name) => (e) => {
    onChange({ ...filters, [name]: e.target.value });
  };

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={filters.search}
            onChange={handleField('search')}
            placeholder="Search by key, title, or description..."
            aria-label="Search issues"
            className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
          />
        </div>

        <Select
          aria-label="Filter by status"
          value={filters.status}
          onChange={handleField('status')}
          options={[{ value: '', label: 'All statuses' }, ...ISSUE_STATUS_OPTIONS]}
        />

        <Select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={handleField('priority')}
          options={[{ value: '', label: 'All priorities' }, ...ISSUE_PRIORITY_OPTIONS]}
        />

        <Select
          aria-label="Filter by type"
          value={filters.type}
          onChange={handleField('type')}
          options={[{ value: '', label: 'All types' }, ...ISSUE_TYPE_OPTIONS]}
        />

        <Select
          aria-label="Sort issues"
          value={filters.sort}
          onChange={handleField('sort')}
          options={[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
            { value: 'updated', label: 'Recently updated' },
            { value: 'priority_desc', label: 'Highest priority' },
            { value: 'priority_asc', label: 'Lowest priority' },
          ]}
        />
      </div>

      {(showAssigneeFilter || hasActiveFilters) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          {showAssigneeFilter ? (
            <div className="w-full sm:w-64">
              <Select
                aria-label="Filter by assignee"
                value={filters.assignee}
                onChange={handleField('assignee')}
                options={[
                  { value: '', label: 'All assignees' },
                  { value: 'unassigned', label: 'Unassigned' },
                  ...members.map((m) => ({
                    value: m.user.id,
                    label: m.user.name,
                  })),
                ]}
              />
            </div>
          ) : (
            <div />
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] transition hover:text-violet-500"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};
