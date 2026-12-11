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

const AUTH_COOKIE_NAME = 'issuesphere_token';

module.exports = {
  SYSTEM_ROLES,
  PROJECT_ROLES,
  PROJECT_STATUSES,
  AUTH_COOKIE_NAME,
};
