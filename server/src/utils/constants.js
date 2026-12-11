const SYSTEM_ROLES = Object.freeze({
  ADMIN: 'admin',
  MEMBER: 'member',
});

const PROJECT_ROLES = Object.freeze({
  OWNER: 'owner',
  LEAD: 'lead',
  MEMBER: 'member',
});

const PROJECT_STATUSES = Object.freeze({
  ACTIVE: 'active',
  ARCHIVED: 'archived',
});

const ISSUE_TYPES = Object.freeze({
  BUG: 'bug',
  TASK: 'task',
  FEATURE: 'feature',
  IMPROVEMENT: 'improvement',
});

const ISSUE_STATUSES = Object.freeze({
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  IN_REVIEW: 'in_review',
  DONE: 'done',
});

const ISSUE_PRIORITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

const AUTH_COOKIE_NAME = 'issuesphere_token';

module.exports = {
  SYSTEM_ROLES,
  PROJECT_ROLES,
  PROJECT_STATUSES,
  ISSUE_TYPES,
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
  AUTH_COOKIE_NAME,
};
