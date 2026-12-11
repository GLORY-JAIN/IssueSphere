import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { projectApi } from '../api/project.api';
import { useAuth } from '../hooks/useAuth';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Spinner } from '../components/common/Spinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { ProjectMembersPanel } from '../components/projects/ProjectMembersPanel';
import {
  PROJECT_ROLES,
  PROJECT_ROLE_LABELS,
  PROJECT_STATUSES,
  SYSTEM_ROLES,
} from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

export const ProjectDetailPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadProject = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await projectApi.getProjectById(projectId);
      setProject(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load project'));
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const isAdmin = user?.role === SYSTEM_ROLES.ADMIN;
  const actorRole = project?.currentUserRole;
  const canManage =
    isAdmin || actorRole === PROJECT_ROLES.OWNER || actorRole === PROJECT_ROLES.LEAD;
  const canDelete = isAdmin || actorRole === PROJECT_ROLES.OWNER;

  const handleUpdate = async (payload) => {
    const updated = await projectApi.updateProject(projectId, payload);
    setProject(updated);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await projectApi.deleteProject(projectId);
      navigate('/projects', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete project'));
      setIsDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddMember = async (payload) => {
    const updated = await projectApi.addMember(projectId, payload);
    setProject(updated);
  };

  const handleRemoveMember = async (userId) => {
    const updated = await projectApi.removeMember(projectId, userId);
    setProject(updated);
  };

  if (isLoading) {
    return <Spinner label="Loading project details..." />;
  }

  if (error && !project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {project.key}
              </span>
              <Badge tone={project.status === PROJECT_STATUSES.ACTIVE ? 'emerald' : 'slate'}>
                {project.status === PROJECT_STATUSES.ACTIVE ? 'Active' : 'Archived'}
              </Badge>
              {actorRole && (
                <Badge tone="indigo">
                  Your role: {PROJECT_ROLE_LABELS[actorRole] || actorRole}
                </Badge>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-900">{project.name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {project.description || 'No project description provided.'}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              Owner: {project.owner?.name} · Created {formatDate(project.createdAt)}
            </p>
          </div>

          {(canManage || canDelete) && (
            <div className="flex shrink-0 items-center gap-2">
              {canManage && (
                <Button variant="secondary" size="sm" onClick={() => setIsEditOpen(true)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              )}
              {canDelete && (
                <Button variant="danger" size="sm" onClick={() => setIsDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <ProjectMembersPanel
        project={project}
        canManage={canManage}
        actorRole={actorRole}
        isAdmin={isAdmin}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
      />

      <ProjectFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdate}
        initialProject={project}
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete project"
        message={`Are you sure you want to delete "${project.name}" (${project.key})? This action cannot be undone.`}
        confirmLabel="Delete project"
        isLoading={isDeleting}
      />
    </div>
  );
};
