import { IssueCard } from './IssueCard';
import { ISSUE_STATUSES, ISSUE_STATUS_LABELS } from '../../utils/constants';

const COLUMNS = [
  { status: ISSUE_STATUSES.TODO, dotClass: 'bg-slate-400' },
  { status: ISSUE_STATUSES.IN_PROGRESS, dotClass: 'bg-cyan-500' },
  { status: ISSUE_STATUSES.IN_REVIEW, dotClass: 'bg-amber-500' },
  { status: ISSUE_STATUSES.DONE, dotClass: 'bg-emerald-500' },
];

export const IssueBoard = ({ issues, onStatusChange }) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map(({ status, dotClass }) => {
        const columnIssues = issues.filter((issue) => issue.status === status);
        return (
          <div
            key={status}
            className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-3.5"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                <h3 className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                  {ISSUE_STATUS_LABELS[status]}
                </h3>
              </div>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                {columnIssues.length}
              </span>
            </div>

            <div className="space-y-3">
              {columnIssues.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-strong)] py-8 text-center text-xs text-[var(--text-muted)]">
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
