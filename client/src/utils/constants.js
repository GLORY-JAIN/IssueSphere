export const SYSTEM_ROLES = Object.freeze({
  ADMIN: 'admin',
  MEMBER: 'member',
});

export const PROJECT_ROLES = Object.freeze({
  OWNER: 'owner',
  LEAD: 'lead',
  MEMBER: 'member',
});

export const PROJECT_STATUSES = Object.freeze({
  ACTIVE: 'active',
  ARCHIVED: 'archived',
});

export const PROJECT_ROLE_LABELS = Object.freeze({
  owner: 'Owner',
  lead: 'Lead',
  member: 'Member',
});

export const ISSUE_TYPES = Object.freeze({
  BUG: 'bug',
  TASK: 'task',
  FEATURE: 'feature',
  IMPROVEMENT: 'improvement',
});

export const ISSUE_STATUSES = Object.freeze({
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  IN_REVIEW: 'in_review',
  DONE: 'done',
});

export const ISSUE_PRIORITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

export const ISSUE_TYPE_LABELS = Object.freeze({
  bug: 'Bug',
  task: 'Task',
  feature: 'Feature',
  improvement: 'Improvement',
});

export const ISSUE_STATUS_LABELS = Object.freeze({
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
});

export const ISSUE_PRIORITY_LABELS = Object.freeze({
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
});

export const ISSUE_STATUS_OPTIONS = [
  { value: ISSUE_STATUSES.TODO, label: ISSUE_STATUS_LABELS.todo },
  { value: ISSUE_STATUSES.IN_PROGRESS, label: ISSUE_STATUS_LABELS.in_progress },
  { value: ISSUE_STATUSES.IN_REVIEW, label: ISSUE_STATUS_LABELS.in_review },
  { value: ISSUE_STATUSES.DONE, label: ISSUE_STATUS_LABELS.done },
];

export const ISSUE_PRIORITY_OPTIONS = [
  { value: ISSUE_PRIORITIES.LOW, label: ISSUE_PRIORITY_LABELS.low },
  { value: ISSUE_PRIORITIES.MEDIUM, label: ISSUE_PRIORITY_LABELS.medium },
  { value: ISSUE_PRIORITIES.HIGH, label: ISSUE_PRIORITY_LABELS.high },
  { value: ISSUE_PRIORITIES.CRITICAL, label: ISSUE_PRIORITY_LABELS.critical },
];

export const ISSUE_TYPE_OPTIONS = [
  { value: ISSUE_TYPES.TASK, label: ISSUE_TYPE_LABELS.task },
  { value: ISSUE_TYPES.BUG, label: ISSUE_TYPE_LABELS.bug },
  { value: ISSUE_TYPES.FEATURE, label: ISSUE_TYPE_LABELS.feature },
  { value: ISSUE_TYPES.IMPROVEMENT, label: ISSUE_TYPE_LABELS.improvement },
];
