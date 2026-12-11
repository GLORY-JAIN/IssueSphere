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
  <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {footerLink && (
        <Link
          to={footerLink}
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500"
        >
          {footerLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>

    {issues.length === 0 ? (
      <div className="mt-4 flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
        {emptyText}
      </div>
    ) : (
      <ul className="mt-4 divide-y divide-slate-100">
        {issues.map((issue) => (
          <li key={issue.id} className="py-3 first:pt-0 last:pb-0">
            <Link
              to={`/issues/${issue.id}`}
              className="group flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-600">
                    {issue.issueKey}
                  </span>
                  <span className="truncate text-sm font-medium text-slate-900 group-hover:text-indigo-600">
                    {issue.title}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {issue.project?.name}
                  {issue.assignee ? ` · ${issue.assignee.name}` : ' · Unassigned'}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {issue.dueDate && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs ${
                      highlightOverdue ? 'font-medium text-red-600' : 'text-slate-500'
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
