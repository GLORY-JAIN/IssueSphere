const Issue = require('../models/Issue');
const Project = require('../models/Project');
const {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  PROJECT_STATUSES,
} = require('../utils/constants');
const { getProjectRole, isSystemAdmin } = require('../utils/projectPermissions');

const buildZeroMap = (enumObj) =>
  Object.values(enumObj).reduce((acc, key) => {
    acc[key] = 0;
    return acc;
  }, {});

const serializeCompactIssue = (issue) => ({
  id: issue._id.toString(),
  issueKey: issue.issueKey,
  title: issue.title,
  type: issue.type,
  status: issue.status,
  priority: issue.priority,
  dueDate: issue.dueDate,
  createdAt: issue.createdAt,
  updatedAt: issue.updatedAt,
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
  reporter: issue.reporter
    ? {
        id: issue.reporter._id.toString(),
        name: issue.reporter.name,
      }
    : null,
});

const getDashboardSummary = async (currentUser) => {
  const projectFilter = isSystemAdmin(currentUser)
    ? {}
    : { $or: [{ owner: currentUser._id }, { 'members.user': currentUser._id }] };

  const accessibleProjects = await Project.find(projectFilter)
    .select('name key status owner members updatedAt')
    .sort({ updatedAt: -1 });

  const totalProjects = accessibleProjects.length;
  const activeProjects = accessibleProjects.filter(
    (p) => p.status === PROJECT_STATUSES.ACTIVE
  ).length;
  const archivedProjects = totalProjects - activeProjects;

  const byStatus = buildZeroMap(ISSUE_STATUSES);
  const byPriority = buildZeroMap(ISSUE_PRIORITIES);

  if (totalProjects === 0) {
    return {
      overview: {
        totalProjects: 0,
        activeProjects: 0,
        archivedProjects: 0,
        totalIssues: 0,
        assignedIssues: 0,
        unassignedIssues: 0,
        overdueIssues: 0,
        myAssignedIssues: 0,
      },
      byStatus,
      byPriority,
      recentIssues: [],
      myTasks: [],
      overdueIssues: [],
      projectStats: [],
    };
  }

  const projectIds = accessibleProjects.map((p) => p._id);
  const now = new Date();

  const [facetResult, recentDocs, myTaskDocs, overdueDocs] = await Promise.all([
    Issue.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalIssues: { $sum: 1 },
                assignedIssues: {
                  $sum: { $cond: [{ $ne: ['$assignee', null] }, 1, 0] },
                },
                unassignedIssues: {
                  $sum: { $cond: [{ $eq: ['$assignee', null] }, 1, 0] },
                },
                myAssignedIssues: {
                  $sum: { $cond: [{ $eq: ['$assignee', currentUser._id] }, 1, 0] },
                },
                overdueIssues: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$dueDate', null] },
                          { $lt: ['$dueDate', now] },
                          { $ne: ['$status', ISSUE_STATUSES.DONE] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ],
          byPriority: [
            { $group: { _id: '$priority', count: { $sum: 1 } } },
          ],
          byProject: [
            {
              $group: {
                _id: '$project',
                totalIssues: { $sum: 1 },
                doneIssues: {
                  $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.DONE] }, 1, 0] },
                },
                inProgressIssues: {
                  $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.IN_PROGRESS] }, 1, 0] },
                },
                overdueIssues: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$dueDate', null] },
                          { $lt: ['$dueDate', now] },
                          { $ne: ['$status', ISSUE_STATUSES.DONE] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    ]),
    Issue.find({ project: { $in: projectIds } })
      .populate('project', 'name key')
      .populate('assignee', 'name')
      .populate('reporter', 'name')
      .sort({ createdAt: -1 })
      .limit(5),
    Issue.find({
      project: { $in: projectIds },
      assignee: currentUser._id,
      status: { $ne: ISSUE_STATUSES.DONE },
    })
      .populate('project', 'name key')
      .populate('assignee', 'name')
      .populate('reporter', 'name')
      .sort({ dueDate: 1, updatedAt: -1 })
      .limit(5),
    Issue.find({
      project: { $in: projectIds },
      dueDate: { $ne: null, $lt: now },
      status: { $ne: ISSUE_STATUSES.DONE },
    })
      .populate('project', 'name key')
      .populate('assignee', 'name')
      .populate('reporter', 'name')
      .sort({ dueDate: 1 })
      .limit(5),
  ]);

  const aggregated = facetResult[0] || {};
  const totals = aggregated.totals?.[0] || {
    totalIssues: 0,
    assignedIssues: 0,
    unassignedIssues: 0,
    myAssignedIssues: 0,
    overdueIssues: 0,
  };

  for (const row of aggregated.byStatus || []) {
    if (Object.prototype.hasOwnProperty.call(byStatus, row._id)) {
      byStatus[row._id] = row.count;
    }
  }

  for (const row of aggregated.byPriority || []) {
    if (Object.prototype.hasOwnProperty.call(byPriority, row._id)) {
      byPriority[row._id] = row.count;
    }
  }

  const projectStatsMap = new Map(
    (aggregated.byProject || []).map((row) => [row._id.toString(), row])
  );

  const projectStats = accessibleProjects.map((project) => {
    const counts = projectStatsMap.get(project._id.toString()) || {
      totalIssues: 0,
      doneIssues: 0,
      inProgressIssues: 0,
      overdueIssues: 0,
    };
    const openIssues = counts.totalIssues - counts.doneIssues;
    const completionRate =
      counts.totalIssues > 0
        ? Math.round((counts.doneIssues / counts.totalIssues) * 100)
        : 0;

    return {
      id: project._id.toString(),
      name: project.name,
      key: project.key,
      status: project.status,
      memberCount: (project.members || []).length,
      currentUserRole: getProjectRole(project, currentUser),
      totalIssues: counts.totalIssues,
      openIssues,
      doneIssues: counts.doneIssues,
      inProgressIssues: counts.inProgressIssues,
      overdueIssues: counts.overdueIssues,
      completionRate,
    };
  });

  return {
    overview: {
      totalProjects,
      activeProjects,
      archivedProjects,
      totalIssues: totals.totalIssues,
      assignedIssues: totals.assignedIssues,
      unassignedIssues: totals.unassignedIssues,
      overdueIssues: totals.overdueIssues,
      myAssignedIssues: totals.myAssignedIssues,
    },
    byStatus,
    byPriority,
    recentIssues: recentDocs.map(serializeCompactIssue),
    myTasks: myTaskDocs.map(serializeCompactIssue),
    overdueIssues: overdueDocs.map(serializeCompactIssue),
    projectStats,
  };
};

module.exports = {
  getDashboardSummary,
};
