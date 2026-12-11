const { ActivityLog } = require('../models/ActivityLog');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { canReadProject, isSystemAdmin } = require('../utils/projectPermissions');

const recordActivity = async ({
  project,
  issue = null,
  actor,
  action,
  summary,
  metadata = {},
}) => {
  if (!project || !actor || !action || !summary) {
    return null;
  }

  return ActivityLog.create({
    project,
    issue,
    actor,
    action,
    summary,
    metadata,
  });
};

const serializeActivity = (entry) => ({
  id: entry._id.toString(),
  action: entry.action,
  summary: entry.summary,
  metadata: entry.metadata || {},
  createdAt: entry.createdAt,
  actor: entry.actor
    ? {
        id: entry.actor._id.toString(),
        name: entry.actor.name,
      }
    : null,
  project: entry.project
    ? {
        id: entry.project._id.toString(),
        name: entry.project.name,
        key: entry.project.key,
      }
    : null,
  issue: entry.issue
    ? {
        id: entry.issue._id.toString(),
        issueKey: entry.issue.issueKey,
        title: entry.issue.title,
      }
    : null,
});

const listRecentActivity = async (currentUser, { projectId, limit = 15 } = {}) => {
  let projectFilter;

  if (projectId) {
    const project = await Project.findById(projectId).select('_id owner members');
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }
    if (!canReadProject(project, currentUser)) {
      throw new ApiError(403, 'You do not have access to this project');
    }
    projectFilter = project._id;
  } else {
    const accessQuery = isSystemAdmin(currentUser)
      ? {}
      : { $or: [{ owner: currentUser._id }, { 'members.user': currentUser._id }] };
    const accessibleProjects = await Project.find(accessQuery).select('_id');
    const projectIds = accessibleProjects.map((p) => p._id);
    if (projectIds.length === 0) {
      return [];
    }
    projectFilter = { $in: projectIds };
  }

  const entries = await ActivityLog.find({ project: projectFilter })
    .populate('actor', 'name')
    .populate('project', 'name key')
    .populate('issue', 'issueKey title')
    .sort({ createdAt: -1 })
    .limit(limit);

  return entries.map(serializeActivity);
};

module.exports = {
  recordActivity,
  listRecentActivity,
};
