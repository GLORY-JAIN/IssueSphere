import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  Clock,
  FolderPlus,
  GitCommitHorizontal,
  PlusCircle,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { formatDate } from '../../utils/formatters';

const ACTION_ICONS = {
  'project.created': FolderPlus,
  'project.updated': GitCommitHorizontal,
  'project.member_added': UserPlus,
  'project.member_removed': UserPlus,
  'issue.created': PlusCircle,
  'issue.status_changed': ArrowRightLeft,
  'issue.priority_changed': GitCommitHorizontal,
  'issue.assigned': UserCheck,
  'issue.updated': GitCommitHorizontal,
  'issue.deleted': Trash2,
};

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(isoDate);
};

export const ActivityTimeline = ({ activities = [] }) => (
  <section
    aria-label="Recent Activity Timeline"
    className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
  >
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-cyan-500" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Recent Activity Timeline
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          Real audit stream across your accessible projects
        </p>
      </div>
      <Badge variant="slate">{activities.length} events</Badge>
    </div>

    {activities.length === 0 ? (
      <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-4 py-8 text-center">
        <p className="text-sm font-medium text-[var(--text-primary)]">No activity recorded yet</p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Project updates, assignments, and issue transitions appear here as teams work.
        </p>
      </div>
    ) : (
      <ol className="mt-4 space-y-3">
        {activities.map((entry) => {
          const Icon = ACTION_ICONS[entry.action] || GitCommitHorizontal;
          const projectUrl = entry.project?.id ? `/projects/${entry.project.id}` : null;
          const issueUrl = entry.issue?.id ? `/issues/${entry.issue.id}` : null;

          return (
            <li
              key={entry.id}
              className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3 transition hover:border-[var(--border-strong)]"
            >
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400">
                <Icon className="h-3.5 w-3.5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs leading-snug text-[var(--text-primary)]">
                  <span className="font-semibold">{entry.actor?.name || 'System'}</span>{' '}
                  <span className="text-[var(--text-secondary)]">· {entry.summary}</span>
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                  {entry.project?.key && projectUrl && (
                    <Link
                      to={projectUrl}
                      className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-medium text-[var(--text-secondary)] hover:text-violet-500"
                    >
                      {entry.project.key}
                    </Link>
                  )}
                  {entry.issue?.issueKey && issueUrl && (
                    <Link
                      to={issueUrl}
                      className="font-medium text-violet-500 hover:underline"
                    >
                      {entry.issue.issueKey}
                    </Link>
                  )}
                  <span>{formatRelativeTime(entry.createdAt)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    )}
  </section>
);
