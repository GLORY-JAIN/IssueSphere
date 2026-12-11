const mongoose = require('mongoose');
const {
  getProjectRole,
  canReadProject,
  canManageProject,
  canDeleteProject,
} = require('../../src/utils/projectPermissions');
const {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
} = require('../../src/validators/project.validator');
const { PROJECT_ROLES, SYSTEM_ROLES } = require('../../src/utils/constants');

describe('Project Permissions & Validators Unit Tests', () => {
  const ownerId = new mongoose.Types.ObjectId().toString();
  const leadId = new mongoose.Types.ObjectId().toString();
  const memberId = new mongoose.Types.ObjectId().toString();
  const outsiderId = new mongoose.Types.ObjectId().toString();

  const project = {
    owner: { _id: ownerId },
    members: [
      { user: { _id: ownerId }, role: PROJECT_ROLES.OWNER },
      { user: { _id: leadId }, role: PROJECT_ROLES.LEAD },
      { user: memberId, role: PROJECT_ROLES.MEMBER },
    ],
  };

  test('getProjectRole resolves owner, lead, member, and outsider accurately', () => {
    expect(getProjectRole(project, { _id: ownerId })).toBe(PROJECT_ROLES.OWNER);
    expect(getProjectRole(project, { _id: leadId })).toBe(PROJECT_ROLES.LEAD);
    expect(getProjectRole(project, { _id: memberId })).toBe(PROJECT_ROLES.MEMBER);
    expect(getProjectRole(project, { _id: outsiderId })).toBeNull();
  });

  test('permission helpers enforce system and project role hierarchy', () => {
    const owner = { _id: ownerId, role: SYSTEM_ROLES.MEMBER };
    const lead = { _id: leadId, role: SYSTEM_ROLES.MEMBER };
    const member = { _id: memberId, role: SYSTEM_ROLES.MEMBER };
    const outsider = { _id: outsiderId, role: SYSTEM_ROLES.MEMBER };
    const admin = { _id: outsiderId, role: SYSTEM_ROLES.ADMIN };

    expect(canReadProject(project, member)).toBe(true);
    expect(canReadProject(project, outsider)).toBe(false);
    expect(canReadProject(project, admin)).toBe(true);

    expect(canManageProject(project, owner)).toBe(true);
    expect(canManageProject(project, lead)).toBe(true);
    expect(canManageProject(project, member)).toBe(false);
    expect(canManageProject(project, admin)).toBe(true);

    expect(canDeleteProject(project, owner)).toBe(true);
    expect(canDeleteProject(project, lead)).toBe(false);
    expect(canDeleteProject(project, member)).toBe(false);
    expect(canDeleteProject(project, admin)).toBe(true);
  });

  test('project Zod validators enforce key format, non-empty updates, and member role constraints', () => {
    const created = createProjectSchema.safeParse({
      body: { name: 'IssueSphere', key: 'iss', description: 'Core' },
    });
    expect(created.success).toBe(true);
    expect(created.data.body.key).toBe('ISS');

    const badKey = createProjectSchema.safeParse({
      body: { name: 'IssueSphere', key: '1bad' },
    });
    expect(badKey.success).toBe(false);

    const emptyUpdate = updateProjectSchema.safeParse({
      params: { projectId: ownerId },
      body: {},
    });
    expect(emptyUpdate.success).toBe(false);

    const ownerRoleAdd = addMemberSchema.safeParse({
      params: { projectId: ownerId },
      body: { email: 'user@example.com', role: PROJECT_ROLES.OWNER },
    });
    expect(ownerRoleAdd.success).toBe(false);
  });
});
