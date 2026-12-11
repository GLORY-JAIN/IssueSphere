import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { Badge } from '../common/Badge';
import { PROJECT_ROLE_LABELS, PROJECT_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

const ROLE_TONES = {
  owner: 'indigo',
  lead: 'amber',
  member: 'slate',
};

export const ProjectCard = ({ project }) => {
  const isArchived = project.status === PROJECT_STATUSES.ARCHIVED;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {project.key}
            </span>
            {isArchived && <Badge tone="slate">Archived</Badge>}
          </div>
          {project.currentUserRole && (
            <Badge tone={ROLE_TONES[project.currentUserRole] || 'slate'}>
              {PROJECT_ROLE_LABELS[project.currentUserRole] || project.currentUserRole}
            </Badge>
          )}
        </div>

        <h3 className="mt-3 text-base font-semibold text-slate-900 group-hover:text-indigo-600">
          {project.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
          {project.description || 'No description provided.'}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {project.members?.length || 1} member{project.members?.length === 1 ? '' : 's'}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-indigo-600">
          Updated {formatDate(project.updatedAt)}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
};
