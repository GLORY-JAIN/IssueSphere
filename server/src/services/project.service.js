const Project = require('../models/Project');
const Issue = require('../models/Issue');
const User = require('../models/User');
const { ActivityLog } = require('../models/ActivityLog');
const { recordActivity } = require('./activity.service');
const ApiError = require('../utils/ApiError');
const { ISSUE_STATUSES, PROJECT_ROLES } = require('../utils/constants');
const {
  extractId,
  getProjectRole,
  isSystemAdmin,
  canReadProject,
  canManageProject,
  canDeleteProject,
} = require('../utils/projectPermissions');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const POPULATE_FIELDS = [
  { path: 'owner', select: 'name email role' },
  { path: 'members.user', select: 'name email role' },
];

const serializeUserRef = (userDoc) => {
  if (!userDoc) return null;
  if (typeof userDoc === 'object' && userDoc.name) {
    return {
      id: userDoc._id.toString(),
      name: userDoc.name,
      email: userDoc.email,
      role: userDoc.role,
    };
  }
  return { id: extractId(userDoc) };
};

const serializeProject = (project, currentUser, issueStats = undefined) => ({
  id: project._id.toString(),
  name: project.name,
  key: project.key,
  description: project.description,
  status: project.status,
  issueCounter: project.issueCounter,
  owner: serializeUserRef(project.owner),
  members: (project.members || []).map((m) => ({
    user: serializeUserRef(m.user),
    role: m.role,
    addedAt: m.addedAt,
  })),
  currentUserRole: getProjectRole(project, currentUser),
  ...(issueStats ? { issueStats } : {}),
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

const getIssueStatsMap = async (projectIds) => {
  const emptyStats = () => ({
    total: 0,
    todo: 0,
    inProgress: 0,
    inReview: 0,
    done: 0,
    open: 0,
  });

  if (!projectIds || projectIds.length === 0) {
    return new Map();
  }

  const rows = await Issue.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        total: { $sum: 1 },
        todo: { $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.TODO] }, 1, 0] } },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.IN_PROGRESS] }, 1, 0] },
        },
        inReview: { $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.IN_REVIEW] }, 1, 0] } },
        done: { $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.DONE] }, 1, 0] } },
      },
    },
  ]);

  const map = new Map();
  for (const id of projectIds) {
    map.set(id.toString(), emptyStats());
  }
  for (const row of rows) {
    map.set(row._id.toString(), {
      total: row.total,
      todo: row.todo,
      inProgress: row.inProgress,
      inReview: row.inReview,
      done: row.done,
      open: row.total - row.done,
    });
  }

  return map;
};

const findProjectOrFail = async (projectId) => {
  const project = await Project.findById(projectId).populate(POPULATE_FIELDS);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  return project;
};

const createProject = async ({ name, key, description = '' }, currentUser) => {
  const normalizedKey = key.toUpperCase();
  const existing = await Project.findOne({ key: normalizedKey });
  if (existing) {
    throw new ApiError(409, 'A project with this key already exists', [
      { field: 'key', message: 'Project key is already in use' },
    ]);
  }

  const project = await Project.create({
    name,
    key: normalizedKey,
    description,
    owner: currentUser._id,
    members: [
      {
        user: currentUser._id,
        role: PROJECT_ROLES.OWNER,
      },
    ],
  });

  await project.populate(POPULATE_FIELDS);

  await recordActivity({
    project: project._id,
    actor: currentUser._id,
    action: 'project.created',
    summary: `Created project ${project.key} (${project.name})`,
    metadata: { key: project.key, name: project.name },
  });

  return serializeSingleProjectWithStats(project, currentUser);
};

const listProjects = async (currentUser, { status, search, sort = 'updated' } = {}) => {
  const filter = {};

  if (!isSystemAdmin(currentUser)) {
    filter.$or = [{ owner: currentUser._id }, { 'members.user': currentUser._id }];
  }

  if (status) {
    filter.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$and = [{ $or: [{ name: regex }, { key: regex }] }];
  }

  const sortMap = {
    updated: { updatedAt: -1 },
    newest: { createdAt: -1 },
    name_asc: { name: 1 },
  };

  const projects = await Project.find(filter)
    .populate(POPULATE_FIELDS)
    .sort(sortMap[sort] || sortMap.updated);

  const statsMap = await getIssueStatsMap(projects.map((p) => p._id));

  return projects.map((project) =>
    serializeProject(project, currentUser, statsMap.get(project._id.toString()))
  );
};

const serializeSingleProjectWithStats = async (project, currentUser) => {
  const statsMap = await getIssueStatsMap([project._id]);
  return serializeProject(project, currentUser, statsMap.get(project._id.toString()));
};

const getProjectById = async (projectId, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canReadProject(project, currentUser)) {
    throw new ApiError(403, 'You do not have access to this project');
  }

  return serializeSingleProjectWithStats(project, currentUser);
};

const updateProject = async (projectId, updates, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canManageProject(project, currentUser)) {
    throw new ApiError(403, 'Only project owners, leads, or admins can update this project');
  }

  if (updates.name !== undefined) project.name = updates.name;
  if (updates.description !== undefined) project.description = updates.description;
  if (updates.status !== undefined) project.status = updates.status;

  await project.save();
  await project.populate(POPULATE_FIELDS);

  if (
    updates.name !== undefined ||
    updates.description !== undefined ||
    updates.status !== undefined
  ) {
    await recordActivity({
      project: project._id,
      actor: currentUser._id,
      action: 'project.updated',
      summary: `Updated project ${project.key} (${project.name})`,
      metadata: { status: project.status },
    });
  }

  return serializeSingleProjectWithStats(project, currentUser);
};

const deleteProject = async (projectId, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canDeleteProject(project, currentUser)) {
    throw new ApiError(403, 'Only the project owner or system admin can delete this project');
  }

  await Issue.deleteMany({ project: project._id });
  await ActivityLog.deleteMany({ project: project._id });
  await project.deleteOne();
};

const addProjectMember = async (projectId, { userId, email, role }, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canManageProject(project, currentUser)) {
    throw new ApiError(403, 'Only project owners, leads, or admins can manage members');
  }

  const targetUser = userId
    ? await User.findById(userId)
    : await User.findOne({ email: email.toLowerCase() });

  if (!targetUser || !targetUser.isActive) {
    throw new ApiError(404, 'Target user not found');
  }

  const targetId = targetUser._id.toString();
  const alreadyMember =
    extractId(project.owner) === targetId ||
    project.members.some((m) => extractId(m.user) === targetId);

  if (alreadyMember) {
    throw new ApiError(409, 'User is already a member of this project');
  }

  const assignedRole = role || PROJECT_ROLES.MEMBER;
  project.members.push({
    user: targetUser._id,
    role: assignedRole,
  });

  await project.save();
  await project.populate(POPULATE_FIELDS);

  await recordActivity({
    project: project._id,
    actor: currentUser._id,
    action: 'project.member_added',
    summary: `Added ${targetUser.name} to ${project.key} as ${assignedRole}`,
    metadata: { memberName: targetUser.name, role: assignedRole },
  });

  return serializeSingleProjectWithStats(project, currentUser);
};

const removeProjectMember = async (projectId, targetUserId, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canManageProject(project, currentUser)) {
    throw new ApiError(403, 'Only project owners, leads, or admins can manage members');
  }

  if (extractId(project.owner) === targetUserId) {
    throw new ApiError(400, 'Cannot remove the project owner');
  }

  const memberIndex = project.members.findIndex(
    (m) => extractId(m.user) === targetUserId
  );
  if (memberIndex === -1) {
    throw new ApiError(404, 'User is not a member of this project');
  }

  const targetMember = project.members[memberIndex];
  const actorRole = getProjectRole(project, currentUser);
  if (
    !isSystemAdmin(currentUser) &&
    actorRole === PROJECT_ROLES.LEAD &&
    targetMember.role === PROJECT_ROLES.LEAD
  ) {
    throw new ApiError(403, 'Project leads cannot remove other leads');
  }

  const removedMemberName =
    targetMember.user && targetMember.user.name ? targetMember.user.name : 'member';

  project.members.splice(memberIndex, 1);
  await project.save();
  await Issue.updateMany(
    { project: project._id, assignee: targetUserId },
    { $set: { assignee: null } }
  );
  await project.populate(POPULATE_FIELDS);

  await recordActivity({
    project: project._id,
    actor: currentUser._id,
    action: 'project.member_removed',
    summary: `Removed ${removedMemberName} from ${project.key}`,
    metadata: { memberName: removedMemberName },
  });

  return serializeSingleProjectWithStats(project, currentUser);
};

module.exports = {
  createProject,
  listProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
};
