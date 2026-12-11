const { PROJECT_ROLES, SYSTEM_ROLES } = require('./constants');

const extractId = (entity) => {
  if (!entity) return null;
  if (typeof entity === 'string') return entity;
  if (entity._id) return entity._id.toString();
  return entity.toString();
};

/**
 * Resolves a user's project-level role ('owner' | 'lead' | 'member' | null).
 */
const getProjectRole = (project, user) => {
  if (!project || !user) return null;
  const userId = extractId(user);
  if (!userId) return null;

  if (extractId(project.owner) === userId) {
    return PROJECT_ROLES.OWNER;
  }

  const membership = (project.members || []).find(
    (member) => extractId(member.user) === userId
  );

  return membership ? membership.role : null;
};

const isSystemAdmin = (user) => user?.role === SYSTEM_ROLES.ADMIN;

const isProjectMember = (project, userId) => Boolean(getProjectRole(project, userId));

const canReadProject = (project, user) =>
  isSystemAdmin(user) || Boolean(getProjectRole(project, user));

const canManageProject = (project, user) => {
  if (isSystemAdmin(user)) return true;
  const role = getProjectRole(project, user);
  return role === PROJECT_ROLES.OWNER || role === PROJECT_ROLES.LEAD;
};

const canDeleteProject = (project, user) =>
  isSystemAdmin(user) || getProjectRole(project, user) === PROJECT_ROLES.OWNER;

const canDeleteIssue = (project, issue, user) => {
  if (!project || !issue || !user) return false;
  if (canManageProject(project, user)) return true;
  return extractId(issue.reporter) === extractId(user);
};

module.exports = {
  extractId,
  getProjectRole,
  isSystemAdmin,
  isProjectMember,
  canReadProject,
  canManageProject,
  canDeleteProject,
  canDeleteIssue,
};
