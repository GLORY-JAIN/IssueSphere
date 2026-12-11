import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CircleDot } from 'lucide-react';
import { Badge } from '../common/Badge';
import { AvatarStack } from '../common/AvatarStack';
import { PROJECT_ROLE_LABELS, PROJECT_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

const ROLE_TONES = {
  owner: 'indigo',
  lead: 'amber',
  member: 'slate',
};

export const ProjectCard = ({ project }) => {
  const isArchived = project.status === PROJECT_STATUSES.ARCHIVED;
  const stats = project.issueStats;
  const totalIssues = stats?.total ?? 0;
  const doneIssues = stats?.done ?? 0;
  const openIssues = stats?.open ?? 0;
  const completionPct = totalIssues > 0 ? Math.round((doneIssues / totalIssues) * 100) : 0;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-violet-500/45 hover:shadow-lg hover:shadow-violet-600/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-xs font-semibold text-violet-600 dark:text-violet-300">
              {project.key}
            </span>
            <Badge tone={isArchived ? 'slate' : 'emerald'}>
              {isArchived ? 'Archived' : 'Active'}
            </Badge>
          </div>
          {project.currentUserRole && (
            <Badge tone={ROLE_TONES[project.currentUserRole] || 'slate'}>
              {PROJECT_ROLE_LABELS[project.currentUserRole] || project.currentUserRole}
            </Badge>
          )}
        </div>

        <h3 className="mt-3.5 text-base font-semibold text-[var(--text-primary)] transition group-hover:text-violet-600 dark:group-hover:text-violet-300">
          {project.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm text-[var(--text-secondary)]">
          {project.description || 'No description provided.'}
        </p>

        {stats && (
          <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <CircleDot className="h-3.5 w-3.5 text-cyan-500" />
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {openIssues}
                </span>{' '}
                open
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {doneIssues}/{totalIssues}
                </span>{' '}
                done
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-2">
          <AvatarStack members={project.members || []} maxVisible={3} />
          <span>
            {project.members?.length || 1} member{project.members?.length === 1 ? '' : 's'}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 font-medium text-violet-600 dark:text-violet-400">
          {formatDate(project.updatedAt)}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
};
