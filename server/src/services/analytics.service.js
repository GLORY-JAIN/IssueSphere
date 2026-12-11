const Issue = require('../models/Issue');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { ISSUE_PRIORITIES, ISSUE_STATUSES } = require('../utils/constants');
const { extractId, isSystemAdmin, canReadProject } = require('../utils/projectPermissions');

const DEFAULT_OVERLOAD_THRESHOLD = Number(process.env.WORKLOAD_OVERLOAD_THRESHOLD) || 5;
const IN_REVIEW_STALE_DAYS = 5;
const HEALTH_WEIGHTS = Object.freeze({
  completionRate: 35,
  onTimeRate: 30,
  criticalHealth: 20,
  assignmentCoverage: 15,
});

const getAccessibleProjects = async (currentUser) => {
  const filter = isSystemAdmin(currentUser)
    ? {}
    : { $or: [{ owner: currentUser._id }, { 'members.user': currentUser._id }] };

  return Project.find(filter)
    .select('name key status owner members updatedAt')
    .populate('owner', 'name')
    .populate('members.user', 'name')
    .sort({ updatedAt: -1 });
};

/**
 * Computes a transparent 0-100 health score for a single project.
 * Returns score: null with status: 'insufficient_data' when the project has no issues.
 * When no issues have due dates, the 30% on-time weight is redistributed proportionally
 * across the remaining three factors so scores are never fabricated from missing dates.
 */
const computeProjectHealth = (project, stats) => {
  const totalIssues = stats?.totalIssues || 0;
  const projectId = project._id ? project._id.toString() : project.id;

  if (totalIssues === 0) {
    return {
      projectId,
      projectKey: project.key,
      projectName: project.name,
      projectStatus: project.status,
      totalIssues: 0,
      openIssues: 0,
      doneIssues: 0,
      score: null,
      status: 'insufficient_data',
      hasDueDateData: false,
      summary: 'No issues recorded yet. Add issues to compute project health.',
      breakdown: {
        completionRate: {
          label: 'Completion rate',
          score: null,
          weight: HEALTH_WEIGHTS.completionRate,
          baseWeight: HEALTH_WEIGHTS.completionRate,
          detail: '0 of 0 issues completed',
        },
        onTimeRate: {
          label: 'On-time delivery',
          score: null,
          weight: HEALTH_WEIGHTS.onTimeRate,
          baseWeight: HEALTH_WEIGHTS.onTimeRate,
          detail: 'No due dates configured',
        },
        criticalHealth: {
          label: 'Critical issue health',
          score: null,
          weight: HEALTH_WEIGHTS.criticalHealth,
          baseWeight: HEALTH_WEIGHTS.criticalHealth,
          detail: 'No critical issues',
        },
        assignmentCoverage: {
          label: 'Assignment coverage',
          score: null,
          weight: HEALTH_WEIGHTS.assignmentCoverage,
          baseWeight: HEALTH_WEIGHTS.assignmentCoverage,
          detail: 'No open issues',
        },
      },
    };
  }

  const doneIssues = stats.doneIssues || 0;
  const openIssues = stats.openIssues || 0;
  const dueDatedIssues = stats.dueDatedIssues || 0;
  const onTimeIssues = stats.onTimeIssues || 0;
  const openCriticalIssues = stats.openCriticalIssues || 0;
  const overdueCriticalIssues = stats.overdueCriticalIssues || 0;
  const assignedOpenIssues = stats.assignedOpenIssues || 0;

  const completionScore = Math.round((doneIssues / totalIssues) * 100);
  const hasDueDateData = dueDatedIssues > 0;
  const onTimeScore = hasDueDateData ? Math.round((onTimeIssues / dueDatedIssues) * 100) : null;

  // Penalize open critical issues (20 pts each) and overdue critical issues (+15 pts extra each)
  const criticalPenalty = openCriticalIssues * 20 + overdueCriticalIssues * 15;
  const criticalScore = Math.max(0, Math.min(100, 100 - criticalPenalty));

  const assignmentScore =
    openIssues === 0 ? 100 : Math.round((assignedOpenIssues / openIssues) * 100);

  const activeWeightSum = hasDueDateData
    ? 100
    : HEALTH_WEIGHTS.completionRate +
      HEALTH_WEIGHTS.criticalHealth +
      HEALTH_WEIGHTS.assignmentCoverage;

  const effectiveWeights = {
    completionRate: Number(((HEALTH_WEIGHTS.completionRate / activeWeightSum) * 100).toFixed(1)),
    onTimeRate: hasDueDateData ? HEALTH_WEIGHTS.onTimeRate : 0,
    criticalHealth: Number(((HEALTH_WEIGHTS.criticalHealth / activeWeightSum) * 100).toFixed(1)),
    assignmentCoverage: Number(
      ((HEALTH_WEIGHTS.assignmentCoverage / activeWeightSum) * 100).toFixed(1)
    ),
  };

  const weightedSum =
    completionScore * effectiveWeights.completionRate +
    (hasDueDateData ? onTimeScore * effectiveWeights.onTimeRate : 0) +
    criticalScore * effectiveWeights.criticalHealth +
    assignmentScore * effectiveWeights.assignmentCoverage;

  const score = Math.round(weightedSum / 100);
  const status = score >= 80 ? 'healthy' : score >= 55 ? 'at_risk' : 'critical';

  const summaryParts = [];
  if (!hasDueDateData) {
    summaryParts.push('On-time weight redistributed (no due dates)');
  } else {
    summaryParts.push(`${onTimeIssues}/${dueDatedIssues} dated issues on time`);
  }
  if (overdueCriticalIssues > 0) {
    summaryParts.push(`${overdueCriticalIssues} overdue critical`);
  }

  return {
    projectId,
    projectKey: project.key,
    projectName: project.name,
    projectStatus: project.status,
    totalIssues,
    openIssues,
    doneIssues,
    score,
    status,
    hasDueDateData,
    summary: summaryParts.join(' · '),
    breakdown: {
      completionRate: {
        label: 'Completion rate',
        score: completionScore,
        weight: effectiveWeights.completionRate,
        baseWeight: HEALTH_WEIGHTS.completionRate,
        detail: `${doneIssues} of ${totalIssues} issues done`,
      },
      onTimeRate: {
        label: 'On-time delivery',
        score: onTimeScore,
        weight: effectiveWeights.onTimeRate,
        baseWeight: HEALTH_WEIGHTS.onTimeRate,
        detail: hasDueDateData
          ? `${onTimeIssues} of ${dueDatedIssues} dated issues on time`
          : 'No issues with due dates (weight redistributed)',
      },
      criticalHealth: {
        label: 'Critical issue health',
        score: criticalScore,
        weight: effectiveWeights.criticalHealth,
        baseWeight: HEALTH_WEIGHTS.criticalHealth,
        detail:
          openCriticalIssues === 0
            ? 'No open critical issues'
            : `${openCriticalIssues} open critical (${overdueCriticalIssues} overdue)`,
      },
      assignmentCoverage: {
        label: 'Assignment coverage',
        score: assignmentScore,
        weight: effectiveWeights.assignmentCoverage,
        baseWeight: HEALTH_WEIGHTS.assignmentCoverage,
        detail:
          openIssues === 0
            ? 'All issues completed'
            : `${assignedOpenIssues} of ${openIssues} open issues assigned`,
      },
    },
  };
};

const aggregateProjectHealthStats = async (projectIds, now = new Date()) => {
  if (projectIds.length === 0) {
    return new Map();
  }

  const rows = await Issue.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $project: {
        project: 1,
        isDone: { $eq: ['$status', ISSUE_STATUSES.DONE] },
        isOpen: { $ne: ['$status', ISSUE_STATUSES.DONE] },
        isCritical: { $eq: ['$priority', ISSUE_PRIORITIES.CRITICAL] },
        hasAssignee: { $ne: ['$assignee', null] },
        hasDueDate: { $ne: ['$dueDate', null] },
        dueDate: 1,
        effectiveResolvedAt: { $ifNull: ['$resolvedAt', '$updatedAt'] },
      },
    },
    {
      $group: {
        _id: '$project',
        totalIssues: { $sum: 1 },
        doneIssues: { $sum: { $cond: ['$isDone', 1, 0] } },
        openIssues: { $sum: { $cond: ['$isOpen', 1, 0] } },
        dueDatedIssues: { $sum: { $cond: ['$hasDueDate', 1, 0] } },
        onTimeIssues: {
          $sum: {
            $cond: [
              {
                $and: [
                  '$hasDueDate',
                  {
                    $cond: [
                      '$isDone',
                      { $lte: ['$effectiveResolvedAt', '$dueDate'] },
                      { $gte: ['$dueDate', now] },
                    ],
                  },
                ],
              },
              1,
              0,
            ],
          },
        },
        openCriticalIssues: {
          $sum: { $cond: [{ $and: ['$isOpen', '$isCritical'] }, 1, 0] },
        },
        overdueCriticalIssues: {
          $sum: {
            $cond: [
              {
                $and: [
                  '$isOpen',
                  '$isCritical',
                  '$hasDueDate',
                  { $lt: ['$dueDate', now] },
                ],
              },
              1,
              0,
            ],
          },
        },
        assignedOpenIssues: {
          $sum: { $cond: [{ $and: ['$isOpen', '$hasAssignee'] }, 1, 0] },
        },
      },
    },
  ]);

  const map = new Map();
  for (const row of rows) {
    map.set(row._id.toString(), row);
  }
  return map;
};

const getProjectHealth = async (projectId, currentUser) => {
  const project = await Project.findById(projectId).select('name key status owner members');
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  if (!canReadProject(project, currentUser)) {
    throw new ApiError(403, 'You do not have access to this project');
  }

  const now = new Date();
  const statsMap = await aggregateProjectHealthStats([project._id], now);
  return computeProjectHealth(project, statsMap.get(project._id.toString()), now);
};

const getTeamWorkload = async (
  accessibleProjects,
  { overloadThreshold = DEFAULT_OVERLOAD_THRESHOLD, now = new Date() } = {}
) => {
  const memberMap = new Map();

  const registerMember = (userDoc) => {
    if (!userDoc) return;
    const id = extractId(userDoc);
    if (!id || memberMap.has(id)) return;
    const name = typeof userDoc === 'object' && userDoc.name ? userDoc.name : 'Team Member';
    memberMap.set(id, {
      userId: id,
      name,
      openCount: 0,
      highCount: 0,
      criticalCount: 0,
      overdueCount: 0,
      inProgressCount: 0,
    });
  };

  for (const project of accessibleProjects) {
    registerMember(project.owner);
    for (const member of project.members || []) {
      registerMember(member.user);
    }
  }

  const projectIds = accessibleProjects.map((p) => p._id);
  const unassigned = {
    openCount: 0,
    highCount: 0,
    criticalCount: 0,
    overdueCount: 0,
  };

  if (projectIds.length > 0) {
    const rows = await Issue.aggregate([
      {
        $match: {
          project: { $in: projectIds },
          status: { $ne: ISSUE_STATUSES.DONE },
        },
      },
      {
        $group: {
          _id: '$assignee',
          openCount: { $sum: 1 },
          highCount: {
            $sum: { $cond: [{ $eq: ['$priority', ISSUE_PRIORITIES.HIGH] }, 1, 0] },
          },
          criticalCount: {
            $sum: { $cond: [{ $eq: ['$priority', ISSUE_PRIORITIES.CRITICAL] }, 1, 0] },
          },
          overdueCount: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ['$dueDate', null] }, { $lt: ['$dueDate', now] }] },
                1,
                0,
              ],
            },
          },
          inProgressCount: {
            $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUSES.IN_PROGRESS] }, 1, 0] },
          },
        },
      },
    ]);

    for (const row of rows) {
      if (!row._id) {
        unassigned.openCount = row.openCount;
        unassigned.highCount = row.highCount;
        unassigned.criticalCount = row.criticalCount;
        unassigned.overdueCount = row.overdueCount;
        continue;
      }

      const id = row._id.toString();
      const existing = memberMap.get(id) || {
        userId: id,
        name: 'Former Member',
        openCount: 0,
        highCount: 0,
        criticalCount: 0,
        overdueCount: 0,
        inProgressCount: 0,
      };
      existing.openCount = row.openCount;
      existing.highCount = row.highCount;
      existing.criticalCount = row.criticalCount;
      existing.overdueCount = row.overdueCount;
      existing.inProgressCount = row.inProgressCount;
      memberMap.set(id, existing);
    }
  }

  const members = Array.from(memberMap.values())
    .map((m) => {
      const isOverloaded = m.openCount >= overloadThreshold;
      const loadLevel = isOverloaded
        ? 'overloaded'
        : m.openCount === 0
          ? 'available'
          : 'balanced';
      return {
        ...m,
        isOverloaded,
        loadLevel,
      };
    })
    .sort(
      (a, b) =>
        b.openCount - a.openCount ||
        b.criticalCount - a.criticalCount ||
        a.name.localeCompare(b.name)
    );

  const totalAssignedOpen = members.reduce((sum, m) => sum + m.openCount, 0);
  const averageOpen =
    members.length > 0 ? Number((totalAssignedOpen / members.length).toFixed(1)) : 0;

  return {
    threshold: overloadThreshold,
    averageOpen,
    overloadedCount: members.filter((m) => m.isOverloaded).length,
    totalAssignedOpen,
    unassigned,
    members,
  };
};

const formatShiftedDateKey = (date, tzOffsetMinutes) => {
  const shifted = new Date(date.getTime() + tzOffsetMinutes * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
};

const getWeeklyProductivity = async (
  projectIds,
  { tzOffsetMinutes = 0, now = new Date() } = {}
) => {
  const offsetMs = tzOffsetMinutes * 60 * 1000;
  const shiftedNow = new Date(now.getTime() + offsetMs);
  const todayUtcMidnightInOffset = Date.UTC(
    shiftedNow.getUTCFullYear(),
    shiftedNow.getUTCMonth(),
    shiftedNow.getUTCDate()
  );
  const startUtc = new Date(todayUtcMidnightInOffset - 6 * 24 * 60 * 60 * 1000 - offsetMs);

  const days = [];
  const dayLookup = new Map();
  const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });

  for (let i = 6; i >= 0; i -= 1) {
    const shiftedDayDate = new Date(todayUtcMidnightInOffset - i * 24 * 60 * 60 * 1000);
    const dateKey = shiftedDayDate.toISOString().slice(0, 10);
    const entry = {
      date: dateKey,
      label: i === 0 ? 'Today' : weekdayFormatter.format(shiftedDayDate),
      created: 0,
      resolved: 0,
    };
    days.push(entry);
    dayLookup.set(dateKey, entry);
  }

  if (projectIds.length > 0) {
    const [result] = await Issue.aggregate([
      {
        $match: {
          project: { $in: projectIds },
          $or: [
            { createdAt: { $gte: startUtc } },
            { status: ISSUE_STATUSES.DONE, resolvedAt: { $gte: startUtc } },
            { status: ISSUE_STATUSES.DONE, resolvedAt: null, updatedAt: { $gte: startUtc } },
          ],
        },
      },
      {
        $facet: {
          created: [
            { $match: { createdAt: { $gte: startUtc } } },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: { $add: ['$createdAt', offsetMs] },
                  },
                },
                count: { $sum: 1 },
              },
            },
          ],
          resolved: [
            { $match: { status: ISSUE_STATUSES.DONE } },
            {
              $addFields: {
                effectiveResolvedAt: { $ifNull: ['$resolvedAt', '$updatedAt'] },
              },
            },
            { $match: { effectiveResolvedAt: { $gte: startUtc } } },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: { $add: ['$effectiveResolvedAt', offsetMs] },
                  },
                },
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]);

    for (const item of result?.created || []) {
      const target = dayLookup.get(item._id);
      if (target) target.created = item.count;
    }
    for (const item of result?.resolved || []) {
      const target = dayLookup.get(item._id);
      if (target) target.resolved = item.count;
    }
  }

  const totalCreated = days.reduce((sum, d) => sum + d.created, 0);
  const totalResolved = days.reduce((sum, d) => sum + d.resolved, 0);

  return {
    days,
    totalCreated,
    totalResolved,
    netChange: totalCreated - totalResolved,
    tzOffsetMinutes,
    hasActivity: totalCreated > 0 || totalResolved > 0,
    windowStart: days[0]?.date || formatShiftedDateKey(now, tzOffsetMinutes),
    windowEnd: days[days.length - 1]?.date || formatShiftedDateKey(now, tzOffsetMinutes),
  };
};

/**
 * Deterministic, rule-based risk analyzer. Never simulates AI predictions.
 */
const analyzeSmartInsights = ({ projectHealths, workload, openIssuesList, now = new Date() }) => {
  const insights = [];
  const staleCutoff = new Date(now.getTime() - IN_REVIEW_STALE_DAYS * 24 * 60 * 60 * 1000);

  // Rule 1: Overdue critical issues
  const overdueCritical = openIssuesList.filter(
    (issue) =>
      issue.priority === ISSUE_PRIORITIES.CRITICAL &&
      issue.dueDate &&
      new Date(issue.dueDate) < now
  );
  if (overdueCritical.length > 0) {
    const first = overdueCritical[0];
    const keys = overdueCritical
      .slice(0, 3)
      .map((i) => i.issueKey)
      .join(', ');
    insights.push({
      id: 'overdue-critical',
      rule: 'overdue_critical_issues',
      severity: 'critical',
      title: `${overdueCritical.length} overdue critical ${
        overdueCritical.length === 1 ? 'issue' : 'issues'
      }`,
      reason: `${keys}${
        overdueCritical.length > 3 ? ` (+${overdueCritical.length - 3} more)` : ''
      } passed due date while still open.`,
      link: `/issues/${first._id.toString()}`,
      actionLabel: 'Inspect issue',
    });
  }

  // Rule 2: Unassigned high-priority or critical issues
  const unassignedUrgent = openIssuesList.filter(
    (issue) =>
      !issue.assignee &&
      (issue.priority === ISSUE_PRIORITIES.HIGH || issue.priority === ISSUE_PRIORITIES.CRITICAL)
  );
  if (unassignedUrgent.length > 0) {
    const first = unassignedUrgent[0];
    insights.push({
      id: 'unassigned-high-priority',
      rule: 'unassigned_high_priority',
      severity: unassignedUrgent.some((i) => i.priority === ISSUE_PRIORITIES.CRITICAL)
        ? 'critical'
        : 'warning',
      title: `${unassignedUrgent.length} unassigned high-priority ${
        unassignedUrgent.length === 1 ? 'issue' : 'issues'
      }`,
      reason: `${first.issueKey} (${first.priority}) has no owner assigned to drive resolution.`,
      link: `/issues/${first._id.toString()}`,
      actionLabel: 'Assign owner',
    });
  }

  // Rule 3: Issues stuck in review > 5 days
  const staleInReview = openIssuesList.filter(
    (issue) => issue.status === ISSUE_STATUSES.IN_REVIEW && new Date(issue.updatedAt) < staleCutoff
  );
  if (staleInReview.length > 0) {
    const first = staleInReview[0];
    insights.push({
      id: 'stale-in-review',
      rule: 'stale_in_review',
      severity: 'warning',
      title: `${staleInReview.length} ${
        staleInReview.length === 1 ? 'issue' : 'issues'
      } stuck in review > ${IN_REVIEW_STALE_DAYS}d`,
      reason: `${first.issueKey} has remained in review without updates for more than ${IN_REVIEW_STALE_DAYS} days.`,
      link: `/issues/${first._id.toString()}`,
      actionLabel: 'Review issue',
    });
  }

  // Rule 4: Team workload imbalance
  const overloadedMembers = workload.members.filter((m) => m.isOverloaded);
  const availableMembers = workload.members.filter((m) => m.openCount <= 1);
  if (overloadedMembers.length > 0) {
    const top = overloadedMembers[0];
    const reason =
      availableMembers.length > 0
        ? `${top.name} holds ${top.openCount} open issues (threshold ${workload.threshold}), while ${availableMembers.length} teammate(s) have 0–1 open.`
        : `${top.name} carries ${top.openCount} open issues, exceeding the ${workload.threshold}-issue threshold.`;
    insights.push({
      id: 'workload-imbalance',
      rule: 'workload_imbalance',
      severity: 'warning',
      title: `Workload imbalance detected (${overloadedMembers.length} overloaded)`,
      reason,
      link: '/projects',
      actionLabel: 'Rebalance team',
    });
  }

  // Rule 5: Low project health score
  const atRiskProjects = projectHealths
    .filter((p) => p.score !== null && p.score < 55)
    .sort((a, b) => a.score - b.score);
  if (atRiskProjects.length > 0) {
    const worst = atRiskProjects[0];
    insights.push({
      id: `low-health-${worst.projectId}`,
      rule: 'low_project_health',
      severity: 'critical',
      title: `${worst.projectKey} health score is ${worst.score}/100`,
      reason: `${worst.projectName} is rated critical (${worst.summary}).`,
      link: `/projects/${worst.projectId}`,
      actionLabel: 'Open project',
    });
  }

  const severityOrder = { critical: 0, warning: 1, info: 2 };
  return insights.sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));
};

const getAnalyticsOverview = async (
  currentUser,
  { tzOffsetMinutes = 0, overloadThreshold } = {}
) => {
  const now = new Date();
  const accessibleProjects = await getAccessibleProjects(currentUser);
  const projectIds = accessibleProjects.map((p) => p._id);

  const [healthStatsMap, workload, weeklyProductivity, openIssuesList] = await Promise.all([
    aggregateProjectHealthStats(projectIds, now),
    getTeamWorkload(accessibleProjects, {
      overloadThreshold: overloadThreshold || DEFAULT_OVERLOAD_THRESHOLD,
      now,
    }),
    getWeeklyProductivity(projectIds, { tzOffsetMinutes, now }),
    projectIds.length > 0
      ? Issue.find({
          project: { $in: projectIds },
          status: { $ne: ISSUE_STATUSES.DONE },
        })
          .select('issueKey title project status priority assignee dueDate updatedAt')
          .sort({ updatedAt: 1 })
      : Promise.resolve([]),
  ]);

  const projectHealths = accessibleProjects.map((project) =>
    computeProjectHealth(project, healthStatsMap.get(project._id.toString()), now)
  );

  const scoredProjects = projectHealths.filter((p) => p.score !== null);
  const overallHealthScore =
    scoredProjects.length > 0
      ? Math.round(
          scoredProjects.reduce((sum, p) => sum + p.score * p.totalIssues, 0) /
            scoredProjects.reduce((sum, p) => sum + p.totalIssues, 0)
        )
      : null;

  const overallHealthStatus =
    overallHealthScore === null
      ? 'insufficient_data'
      : overallHealthScore >= 80
        ? 'healthy'
        : overallHealthScore >= 55
          ? 'at_risk'
          : 'critical';

  const insights = analyzeSmartInsights({
    projectHealths,
    workload,
    openIssuesList,
    now,
  });

  return {
    health: {
      overallScore: overallHealthScore,
      overallStatus: overallHealthStatus,
      scoredProjectCount: scoredProjects.length,
      totalProjectCount: projectHealths.length,
      projects: projectHealths,
    },
    workload,
    weeklyProductivity,
    insights: {
      mode: 'rule_based',
      label: 'Rule-based Insights',
      items: insights,
    },
  };
};

module.exports = {
  DEFAULT_OVERLOAD_THRESHOLD,
  IN_REVIEW_STALE_DAYS,
  HEALTH_WEIGHTS,
  computeProjectHealth,
  getProjectHealth,
  getTeamWorkload,
  getWeeklyProductivity,
  analyzeSmartInsights,
  getAnalyticsOverview,
};
