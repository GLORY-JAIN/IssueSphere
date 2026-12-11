import { Link } from 'react-router-dom';
import { Avatar } from '../common/Avatar';
import { IssuePriorityBadge, IssueTypeBadge } from './IssueBadges';
import { ISSUE_STATUS_OPTIONS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export const IssueTable = ({ issues, onStatusChange, showProject = false }) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Key</th>
              <th className="px-4 py-3">Title</th>
              {showProject && <th className="px-4 py-3">Project</th>}
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assignee</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {issues.map((issue) => (
              <tr key={issue.id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-indigo-600">
                  <Link to={`/issues/${issue.id}`} className="hover:underline">
                    {issue.issueKey}
                  </Link>
                </td>
                <td className="max-w-xs px-4 py-3">
                  <Link
                    to={`/issues/${issue.id}`}
                    className="block truncate font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {issue.title}
                  </Link>
                </td>
                {showProject && (
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    <Link to={`/projects/${issue.project?.id}`} className="hover:text-indigo-600">
                      {issue.project?.name || '—'}
                    </Link>
                  </td>
                )}
                <td className="px-4 py-3 whitespace-nowrap">
                  <IssueTypeBadge type={issue.type} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <IssuePriorityBadge priority={issue.priority} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <select
                    aria-label={`Status for ${issue.issueKey}`}
                    value={issue.status}
                    onChange={(e) => onStatusChange(issue.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    {ISSUE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {issue.assignee ? (
                    <div className="flex items-center gap-2">
                      <Avatar name={issue.assignee.name} size="sm" />
                      <span className="text-xs text-slate-700">{issue.assignee.name}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Unassigned</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs whitespace-nowrap text-slate-500">
                  {formatDate(issue.updatedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
