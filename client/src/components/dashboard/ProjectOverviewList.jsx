import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '../common/Badge';
import { PROJECT_ROLE_LABELS, PROJECT_STATUSES } from '../../utils/constants';

export const ProjectOverviewList = ({ projects = [] }) => (
  <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">Project Overview</h2>
      <Link
        to="/projects"
        className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
      >
        All projects
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>

    {projects.length === 0 ? (
      <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] py-8 text-center text-sm text-[var(--text-muted)]">
        No projects yet. Create a project to start tracking issues.
      </div>
    ) : (
      <div className="mt-4 space-y-4">
        {projects.map((project) => (
          <Link
            key={project.id}
            to={`/projects/${project.id}`}
            className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 transition hover:border-violet-500/40 hover:bg-[var(--bg-elevated)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-secondary)]">
                  {project.key}
                </span>
                <span className="font-semibold text-[var(--text-primary)]">{project.name}</span>
                {project.status === PROJECT_STATUSES.ARCHIVED && (
                  <Badge tone="slate">Archived</Badge>
                )}
              </div>

              <div className="flex items-center gap-2">
                {project.overdueIssues > 0 && (
                  <Badge tone="red">{project.overdueIssues} overdue</Badge>
                )}
                {project.currentUserRole && (
                  <Badge tone="indigo">
                    {PROJECT_ROLE_LABELS[project.currentUserRole] || project.currentUserRole}
                  </Badge>
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                {project.doneIssues} of {project.totalIssues} issues done ({project.openIssues} open)
              </span>
              <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                {project.completionRate}%
              </span>
            </div>

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${project.completionRate}%` }}
              />
            </div>
          </Link>
        ))}
      </div>
    )}
  </section>
);
