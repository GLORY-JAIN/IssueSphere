const Project = require('../models/Project');
const Issue = require('../models/Issue');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { PROJECT_ROLES } = require('../utils/constants');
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

const serializeProject = (project, currentUser) => ({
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
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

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
  return serializeProject(project, currentUser);
};

const listProjects = async (currentUser, { status, search } = {}) => {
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

  const projects = await Project.find(filter)
    .populate(POPULATE_FIELDS)
    .sort({ updatedAt: -1 });

  return projects.map((project) => serializeProject(project, currentUser));
};

const getProjectById = async (projectId, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canReadProject(project, currentUser)) {
    throw new ApiError(403, 'You do not have access to this project');
  }

  return serializeProject(project, currentUser);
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
  return serializeProject(project, currentUser);
};

const deleteProject = async (projectId, currentUser) => {
  const project = await findProjectOrFail(projectId);
  if (!canDeleteProject(project, currentUser)) {
    throw new ApiError(403, 'Only the project owner or system admin can delete this project');
  }

  await Issue.deleteMany({ project: project._id });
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

  project.members.push({
    user: targetUser._id,
    role: role || PROJECT_ROLES.MEMBER,
  });

  await project.save();
  await project.populate(POPULATE_FIELDS);
  return serializeProject(project, currentUser);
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

  project.members.splice(memberIndex, 1);
  await project.save();
  await Issue.updateMany(
    { project: project._id, assignee: targetUserId },
    { $set: { assignee: null } }
  );
  await project.populate(POPULATE_FIELDS);
  return serializeProject(project, currentUser);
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
