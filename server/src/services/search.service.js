const Project = require('../models/Project');
const Issue = require('../models/Issue');
const { getProjectRole, isSystemAdmin } = require('../utils/projectPermissions');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const globalSearch = async (currentUser, { q, limit = 6 }) => {
  const regex = new RegExp(escapeRegex(q), 'i');

  const accessFilter = isSystemAdmin(currentUser)
    ? {}
    : { $or: [{ owner: currentUser._id }, { 'members.user': currentUser._id }] };

  const accessibleProjects = await Project.find(accessFilter).select('_id');
  const accessibleProjectIds = accessibleProjects.map((p) => p._id);

  if (accessibleProjectIds.length === 0) {
    return { projects: [], issues: [] };
  }

  const [projects, issues] = await Promise.all([
    Project.find({
      _id: { $in: accessibleProjectIds },
      $or: [{ name: regex }, { key: regex }],
    })
      .select('name key status owner members updatedAt')
      .sort({ updatedAt: -1 })
      .limit(limit),
    Issue.find({
      project: { $in: accessibleProjectIds },
      $or: [{ issueKey: regex }, { title: regex }, { description: regex }],
    })
      .select('issueKey title type status priority project assignee updatedAt')
      .populate('project', 'name key')
      .populate('assignee', 'name')
      .sort({ updatedAt: -1 })
      .limit(limit),
  ]);

  return {
    projects: projects.map((project) => ({
      id: project._id.toString(),
      name: project.name,
      key: project.key,
      status: project.status,
      currentUserRole: getProjectRole(project, currentUser),
    })),
    issues: issues.map((issue) => ({
      id: issue._id.toString(),
      issueKey: issue.issueKey,
      title: issue.title,
      type: issue.type,
      status: issue.status,
      priority: issue.priority,
      project: issue.project
        ? {
            id: issue.project._id.toString(),
            name: issue.project.name,
            key: issue.project.key,
          }
        : null,
      assignee: issue.assignee
        ? {
            id: issue.assignee._id.toString(),
            name: issue.assignee.name,
          }
        : null,
    })),
  };
};

module.exports = {
  globalSearch,
};
