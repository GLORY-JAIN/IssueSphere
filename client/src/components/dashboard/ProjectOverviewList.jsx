import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '../common/Badge';
import { PROJECT_ROLE_LABELS, PROJECT_STATUSES } from '../../utils/constants';

export const ProjectOverviewList = ({ projects = [] }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold text-slate-900">Project Overview</h2>
      <Link
        to="/projects"
        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500"
      >
        All projects
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>

    {projects.length === 0 ? (
      <div className="mt-4 rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
        No projects yet. Create a project to start tracking issues.
      </div>
    ) : (
      <div className="mt-4 space-y-4">
        {projects.map((project) => (
          <Link
            key={project.id}
            to={`/projects/${project.id}`}
            className="block rounded-xl border border-slate-100 p-4 transition hover:border-indigo-200 hover:bg-slate-50/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {project.key}
                </span>
                <span className="font-semibold text-slate-900">{project.name}</span>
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

            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>
                {project.doneIssues} of {project.totalIssues} issues done ({project.openIssues} open)
              </span>
              <span className="font-semibold text-slate-700">{project.completionRate}%</span>
            </div>

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
