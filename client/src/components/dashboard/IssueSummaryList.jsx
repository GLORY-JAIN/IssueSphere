import { Link } from 'react-router-dom';
import { ArrowRight, Calendar } from 'lucide-react';
import { IssuePriorityBadge, IssueStatusBadge } from '../issues/IssueBadges';
import { formatDate } from '../../utils/formatters';

export const IssueSummaryList = ({
  title,
  issues = [],
  emptyText,
  footerLink,
  footerLabel = 'View all',
  highlightOverdue = false,
}) => (
  <section className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
      {footerLink && (
        <Link
          to={footerLink}
          className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
        >
          {footerLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>

    {issues.length === 0 ? (
      <div className="mt-4 flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] py-8 text-center text-sm text-[var(--text-muted)]">
        {emptyText}
      </div>
    ) : (
      <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
        {issues.map((issue) => (
          <li key={issue.id} className="py-3 first:pt-0 last:pb-0">
            <Link
              to={`/issues/${issue.id}`}
              className="group flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-violet-600 dark:text-violet-400">
                    {issue.issueKey}
                  </span>
                  <span className="truncate text-sm font-medium text-[var(--text-primary)] group-hover:text-violet-500">
                    {issue.title}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {issue.project?.name}
                  {issue.assignee ? ` · ${issue.assignee.name}` : ' · Unassigned'}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {issue.dueDate && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs ${
                      highlightOverdue
                        ? 'font-medium text-rose-500 dark:text-rose-400'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(issue.dueDate)}
                  </span>
                )}
                <IssuePriorityBadge priority={issue.priority} />
                <IssueStatusBadge status={issue.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </section>
);
