import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { IssuePriorityBadge, IssueTypeBadge } from './IssueBadges';
import { ISSUE_STATUS_OPTIONS } from '../../utils/constants';
import { formatDate, isIssueOverdue } from '../../utils/formatters';

export const IssueCard = ({ issue, onStatusChange }) => {
  const overdue = isIssueOverdue(issue);

  return (
    <div className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm transition duration-150 hover:border-violet-500/40 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/issues/${issue.id}`}
          className="font-mono text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
        >
          {issue.issueKey}
        </Link>
        <IssuePriorityBadge priority={issue.priority} />
      </div>

      <Link
        to={`/issues/${issue.id}`}
        className="mt-2 block text-sm font-semibold text-[var(--text-primary)] transition group-hover:text-violet-600 dark:group-hover:text-violet-300"
      >
        {issue.title}
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <IssueTypeBadge type={issue.type} />
        {issue.dueDate && (
          <span
            className={`inline-flex items-center gap-1 text-xs ${
              overdue ? 'font-medium text-rose-500 dark:text-rose-400' : 'text-[var(--text-muted)]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(issue.dueDate)}
          </span>
        )}
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
        {issue.assignee ? (
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={issue.assignee.name} size="sm" />
            <span className="truncate text-xs text-[var(--text-secondary)]">
              {issue.assignee.name}
            </span>
          </div>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Unassigned</span>
        )}

        {onStatusChange && (
          <select
            aria-label={`Change status for ${issue.issueKey}`}
            value={issue.status}
            onChange={(e) => onStatusChange(issue.id, e.target.value)}
            className="shrink-0 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] focus:border-violet-500 focus:outline-none"
          >
            {ISSUE_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
};
