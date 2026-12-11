import { Link } from 'react-router-dom';
import { Avatar } from '../common/Avatar';
import { IssuePriorityBadge, IssueTypeBadge } from './IssueBadges';
import { ISSUE_STATUS_OPTIONS } from '../../utils/constants';
import { formatDate, isIssueOverdue } from '../../utils/formatters';

export const IssueTable = ({ issues, onStatusChange, showProject = false }) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
          <thead className="bg-[var(--bg-elevated)]/80 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <tr>
              <th className="px-4 py-3.5">Key</th>
              <th className="px-4 py-3.5">Title</th>
              {showProject && <th className="px-4 py-3.5">Project</th>}
              <th className="px-4 py-3.5">Type</th>
              <th className="px-4 py-3.5">Priority</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Assignee</th>
              <th className="px-4 py-3.5">Due / Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {issues.map((issue) => {
              const overdue = isIssueOverdue(issue);
              return (
                <tr key={issue.id} className="transition hover:bg-[var(--bg-elevated)]/55">
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold whitespace-nowrap text-violet-600 dark:text-violet-400">
                    <Link to={`/issues/${issue.id}`} className="hover:underline">
                      {issue.issueKey}
                    </Link>
                  </td>
                  <td className="max-w-xs px-4 py-3.5">
                    <Link
                      to={`/issues/${issue.id}`}
                      className="block truncate font-medium text-[var(--text-primary)] hover:text-violet-500"
                    >
                      {issue.title}
                    </Link>
                  </td>
                  {showProject && (
                    <td className="px-4 py-3.5 whitespace-nowrap text-[var(--text-secondary)]">
                      <Link
                        to={`/projects/${issue.project?.id}`}
                        className="hover:text-violet-500"
                      >
                        {issue.project?.name || '—'}
                      </Link>
                    </td>
                  )}
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <IssueTypeBadge type={issue.type} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <IssuePriorityBadge priority={issue.priority} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <select
                      aria-label={`Status for ${issue.issueKey}`}
                      value={issue.status}
                      onChange={(e) => onStatusChange(issue.id, e.target.value)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] focus:border-violet-500 focus:outline-none"
                    >
                      {ISSUE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {issue.assignee ? (
                      <div className="flex items-center gap-2">
                        <Avatar name={issue.assignee.name} size="sm" />
                        <span className="text-xs text-[var(--text-secondary)]">
                          {issue.assignee.name}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                    {issue.dueDate ? (
                      <span
                        className={
                          overdue
                            ? 'font-medium text-rose-500 dark:text-rose-400'
                            : 'text-[var(--text-secondary)]'
                        }
                      >
                        Due {formatDate(issue.dueDate)}
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)]">
                        {formatDate(issue.updatedAt)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
