const SYSTEM_ROLES = Object.freeze({
  ADMIN: 'admin',
  MEMBER: 'member',
});

const PROJECT_ROLES = Object.freeze({
  OWNER: 'owner',
  LEAD: 'lead',
  MEMBER: 'member',
});

const AUTH_COOKIE_NAME = 'issuesphere_token';

module.exports = {
  SYSTEM_ROLES,
  PROJECT_ROLES,
  AUTH_COOKIE_NAME,
};
