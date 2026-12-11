import { IssueCard } from './IssueCard';
import { ISSUE_STATUSES, ISSUE_STATUS_LABELS } from '../../utils/constants';

const COLUMNS = [
  ISSUE_STATUSES.TODO,
  ISSUE_STATUSES.IN_PROGRESS,
  ISSUE_STATUSES.IN_REVIEW,
  ISSUE_STATUSES.DONE,
];

export const IssueBoard = ({ issues, onStatusChange }) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((status) => {
        const columnIssues = issues.filter((issue) => issue.status === status);
        return (
          <div
            key={status}
            className="flex flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                {ISSUE_STATUS_LABELS[status]}
              </h3>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                {columnIssues.length}
              </span>
            </div>

            <div className="space-y-3">
              {columnIssues.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-xs text-slate-400">
                  No issues
                </p>
              ) : (
                columnIssues.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} onStatusChange={onStatusChange} />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
