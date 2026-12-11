const mongoose = require('mongoose');
const Issue = require('../models/Issue');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { ISSUE_PRIORITIES, PROJECT_STATUSES } = require('../utils/constants');
const { recordActivity } = require('./activity.service');
const {
  extractId,
  isSystemAdmin,
  isProjectMember,
  canReadProject,
  canDeleteIssue,
} = require('../utils/projectPermissions');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const POPULATE_FIELDS = [
  { path: 'project', select: 'name key status' },
  { path: 'reporter', select: 'name email role' },
  { path: 'assignee', select: 'name email role' },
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

const serializeProjectRef = (projectDoc) => {
  if (!projectDoc) return null;
  if (typeof projectDoc === 'object' && projectDoc.name) {
    return {
      id: projectDoc._id.toString(),
      name: projectDoc.name,
      key: projectDoc.key,
      status: projectDoc.status,
    };
  }
  return { id: extractId(projectDoc) };
};

const serializeIssue = (issue) => ({
  id: issue._id.toString(),
  issueKey: issue.issueKey,
  project: serializeProjectRef(issue.project),
  title: issue.title,
  description: issue.description,
  type: issue.type,
  status: issue.status,
  priority: issue.priority,
  reporter: serializeUserRef(issue.reporter),
  assignee: serializeUserRef(issue.assignee),
  dueDate: issue.dueDate,
  resolvedAt: issue.resolvedAt || null,
  createdAt: issue.createdAt,
  updatedAt: issue.updatedAt,
});

const findProjectAndVerifyAccess = async (projectId, currentUser) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  if (!canReadProject(project, currentUser)) {
    throw new ApiError(403, 'You do not have access to this project');
  }
  return project;
};

const assertValidAssignee = (project, assigneeId) => {
  if (!assigneeId) return;
  if (!isProjectMember(project, assigneeId)) {
    throw new ApiError(400, 'Assignee must be a member of this project', [
      { field: 'assignee', message: 'Selected user is not a member of this project' },
    ]);
  }
};

const buildIssueFilter = ({ baseFilter = {}, status, priority, type, assignee, search }) => {
  const filter = { ...baseFilter };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (type) filter.type = type;

  if (assignee === 'unassigned') {
    filter.assignee = null;
  } else if (assignee) {
    filter.assignee = new mongoose.Types.ObjectId(assignee);
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ issueKey: regex }, { title: regex }, { description: regex }];
  }

  return filter;
};

const queryPaginatedIssues = async (filter, { sort = 'newest', page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const total = await Issue.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  let issues;

  if (sort === 'priority_desc' || sort === 'priority_asc') {
    const direction = sort === 'priority_desc' ? -1 : 1;
    const rows = await Issue.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', ISSUE_PRIORITIES.CRITICAL] }, then: 4 },
                { case: { $eq: ['$priority', ISSUE_PRIORITIES.HIGH] }, then: 3 },
                { case: { $eq: ['$priority', ISSUE_PRIORITIES.MEDIUM] }, then: 2 },
                { case: { $eq: ['$priority', ISSUE_PRIORITIES.LOW] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: direction, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    issues = await Issue.populate(rows, POPULATE_FIELDS);
  } else {
    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      updated: { updatedAt: -1 },
    };

    issues = await Issue.find(filter)
      .populate(POPULATE_FIELDS)
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limit);
  }

  return {
    issues: issues.map(serializeIssue),
    meta: { page, limit, total, totalPages },
  };
};

const createIssue = async (projectId, payload, currentUser) => {
  const project = await findProjectAndVerifyAccess(projectId, currentUser);

  if (project.status === PROJECT_STATUSES.ARCHIVED) {
    throw new ApiError(400, 'Cannot create issues in an archived project');
  }

  assertValidAssignee(project, payload.assignee);

  const updatedProject = await Project.findOneAndUpdate(
    { _id: project._id },
    { $inc: { issueCounter: 1 } },
    { new: true }
  );

  const issueKey = `${updatedProject.key}-${updatedProject.issueCounter}`;

  const issue = await Issue.create({
    issueKey,
    project: project._id,
    title: payload.title,
    description: payload.description || '',
    type: payload.type,
    status: payload.status,
    priority: payload.priority,
    reporter: currentUser._id,
    assignee: payload.assignee || null,
    dueDate: payload.dueDate || null,
  });

  await issue.populate(POPULATE_FIELDS);

  await recordActivity({
    project: project._id,
    issue: issue._id,
    actor: currentUser._id,
    action: 'issue.created',
    summary: `Created ${issue.issueKey}: ${issue.title}`,
    metadata: { issueKey: issue.issueKey, priority: issue.priority, status: issue.status },
  });

  return serializeIssue(issue);
};

const listProjectIssues = async (projectId, query, currentUser) => {
  const project = await findProjectAndVerifyAccess(projectId, currentUser);
  const filter = buildIssueFilter({
    baseFilter: { project: project._id },
    ...query,
  });

  return queryPaginatedIssues(filter, query);
};

const listMyIssues = async (query, currentUser) => {
  const projectQuery = isSystemAdmin(currentUser)
    ? {}
    : { $or: [{ owner: currentUser._id }, { 'members.user': currentUser._id }] };

  const accessibleProjects = await Project.find(projectQuery).select('_id');
  const projectIds = accessibleProjects.map((p) => p._id);

  const filter = buildIssueFilter({
    baseFilter: {
      assignee: currentUser._id,
      project: { $in: projectIds },
    },
    ...query,
  });

  return queryPaginatedIssues(filter, query);
};

const findIssueAndProject = async (issueId, currentUser) => {
  const issue = await Issue.findById(issueId).populate(POPULATE_FIELDS);
  if (!issue) {
    throw new ApiError(404, 'Issue not found');
  }

  const project = await findProjectAndVerifyAccess(extractId(issue.project), currentUser);
  return { issue, project };
};

const getIssueById = async (issueId, currentUser) => {
  const { issue } = await findIssueAndProject(issueId, currentUser);
  return serializeIssue(issue);
};

const updateIssue = async (issueId, updates, currentUser) => {
  const { issue, project } = await findIssueAndProject(issueId, currentUser);

  if (updates.assignee !== undefined && updates.assignee !== null) {
    assertValidAssignee(project, updates.assignee);
  }

  const prevStatus = issue.status;
  const prevPriority = issue.priority;
  const prevAssigneeId = extractId(issue.assignee);

  const editableFields = ['title', 'description', 'type', 'status', 'priority', 'assignee', 'dueDate'];
  let hasChanged = false;
  for (const field of editableFields) {
    if (updates[field] !== undefined) {
      issue[field] = updates[field];
      hasChanged = true;
    }
  }

  await issue.save();
  await issue.populate(POPULATE_FIELDS);

  const nextAssigneeId = extractId(issue.assignee);
  const events = [];
  if (updates.status !== undefined && updates.status !== prevStatus) {
    events.push(
      recordActivity({
        project: project._id,
        issue: issue._id,
        actor: currentUser._id,
        action: 'issue.status_changed',
        summary: `Moved ${issue.issueKey} from ${prevStatus} to ${issue.status}`,
        metadata: { issueKey: issue.issueKey, from: prevStatus, to: issue.status },
      })
    );
  }
  if (updates.priority !== undefined && updates.priority !== prevPriority) {
    events.push(
      recordActivity({
        project: project._id,
        issue: issue._id,
        actor: currentUser._id,
        action: 'issue.priority_changed',
        summary: `Changed ${issue.issueKey} priority to ${issue.priority}`,
        metadata: { issueKey: issue.issueKey, from: prevPriority, to: issue.priority },
      })
    );
  }
  if (updates.assignee !== undefined && nextAssigneeId !== prevAssigneeId) {
    events.push(
      recordActivity({
        project: project._id,
        issue: issue._id,
        actor: currentUser._id,
        action: 'issue.assigned',
        summary: issue.assignee
          ? `Assigned ${issue.issueKey} to ${issue.assignee.name}`
          : `Unassigned ${issue.issueKey}`,
        metadata: { issueKey: issue.issueKey, assigneeName: issue.assignee?.name || null },
      })
    );
  }
  if (events.length === 0 && hasChanged) {
    events.push(
      recordActivity({
        project: project._id,
        issue: issue._id,
        actor: currentUser._id,
        action: 'issue.updated',
        summary: `Updated ${issue.issueKey}: ${issue.title}`,
        metadata: { issueKey: issue.issueKey },
      })
    );
  }
  if (events.length > 0) {
    await Promise.all(events);
  }

  return serializeIssue(issue);
};

const deleteIssue = async (issueId, currentUser) => {
  const { issue, project } = await findIssueAndProject(issueId, currentUser);

  if (!canDeleteIssue(project, issue, currentUser)) {
    throw new ApiError(
      403,
      'Only the issue reporter, project owner, lead, or system admin can delete this issue'
    );
  }

  await recordActivity({
    project: project._id,
    issue: null,
    actor: currentUser._id,
    action: 'issue.deleted',
    summary: `Deleted ${issue.issueKey}: ${issue.title}`,
    metadata: { issueKey: issue.issueKey },
  });

  await issue.deleteOne();
};

module.exports = {
  createIssue,
  listProjectIssues,
  listMyIssues,
  getIssueById,
  updateIssue,
  deleteIssue,
};
