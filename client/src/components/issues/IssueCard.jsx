import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { IssuePriorityBadge, IssueTypeBadge } from './IssueBadges';
import { ISSUE_STATUS_OPTIONS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export const IssueCard = ({ issue, onStatusChange }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300">
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/issues/${issue.id}`}
          className="font-mono text-xs font-semibold text-indigo-600 hover:underline"
        >
          {issue.issueKey}
        </Link>
        <IssuePriorityBadge priority={issue.priority} />
      </div>

      <Link
        to={`/issues/${issue.id}`}
        className="mt-2 block text-sm font-semibold text-slate-900 hover:text-indigo-600"
      >
        {issue.title}
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <IssueTypeBadge type={issue.type} />
        {issue.dueDate && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(issue.dueDate)}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        {issue.assignee ? (
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={issue.assignee.name} size="sm" />
            <span className="truncate text-xs text-slate-600">{issue.assignee.name}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Unassigned</span>
        )}

        {onStatusChange && (
          <select
            aria-label={`Change status for ${issue.issueKey}`}
            value={issue.status}
            onChange={(e) => onStatusChange(issue.id, e.target.value)}
            className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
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
