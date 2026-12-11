import { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { PROJECT_ROLES, PROJECT_ROLE_LABELS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';

const ROLE_TONES = {
  owner: 'indigo',
  lead: 'amber',
  member: 'slate',
};

export const ProjectMembersPanel = ({
  project,
  canManage,
  actorRole,
  isAdmin,
  onAddMember,
  onRemoveMember,
}) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(PROJECT_ROLES.MEMBER);
  const [error, setError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Member email is required');
      return;
    }

    setIsAdding(true);
    setError('');
    try {
      await onAddMember({ email: email.trim().toLowerCase(), role });
      setEmail('');
      setRole(PROJECT_ROLES.MEMBER);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to add member'));
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemove = async (userId) => {
    setRemovingId(userId);
    setError('');
    try {
      await onRemoveMember(userId);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to remove member'));
    } finally {
      setRemovingId(null);
    }
  };

  const canRemoveTarget = (member) => {
    if (!canManage) return false;
    if (member.role === PROJECT_ROLES.OWNER) return false;
    if (!isAdmin && actorRole === PROJECT_ROLES.LEAD && member.role === PROJECT_ROLES.LEAD) {
      return false;
    }
    return true;
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Project Members</h2>
          <p className="text-sm text-slate-500">
            Team members who can access and collaborate on this project.
          </p>
        </div>
        <Badge tone="slate">{project.members?.length || 0} total</Badge>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {canManage && (
        <form onSubmit={handleAdd} className="mt-5 grid gap-3 sm:grid-cols-[1fr_150px_auto] sm:items-end">
          <Input
            name="memberEmail"
            type="email"
            label="Add member by email"
            placeholder="teammate@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
          />
          <Select
            name="memberRole"
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: PROJECT_ROLES.MEMBER, label: 'Member' },
              { value: PROJECT_ROLES.LEAD, label: 'Lead' },
            ]}
          />
          <Button type="submit" isLoading={isAdding}>
            <UserPlus className="h-4 w-4" />
            Add
          </Button>
        </form>
      )}

      <ul className="mt-6 divide-y divide-slate-100">
        {(project.members || []).map((member) => {
          const memberUser = member.user;
          return (
            <li key={memberUser.id} className="flex items-center justify-between gap-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={memberUser.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{memberUser.name}</p>
                  <p className="truncate text-xs text-slate-500">{memberUser.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge tone={ROLE_TONES[member.role] || 'slate'}>
                  {PROJECT_ROLE_LABELS[member.role] || member.role}
                </Badge>
                {canRemoveTarget(member) && (
                  <button
                    type="button"
                    onClick={() => handleRemove(memberUser.id)}
                    disabled={removingId === memberUser.id}
                    aria-label={`Remove ${memberUser.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
