const mongoose = require('mongoose');
const {
  isProjectMember,
  canDeleteIssue,
} = require('../../src/utils/projectPermissions');
const {
  createIssueSchema,
  updateIssueSchema,
  listProjectIssuesSchema,
} = require('../../src/validators/issue.validator');
const {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  PROJECT_ROLES,
  SYSTEM_ROLES,
} = require('../../src/utils/constants');

describe('Issue Permissions & Validators Unit Tests', () => {
  const ownerId = new mongoose.Types.ObjectId().toString();
  const leadId = new mongoose.Types.ObjectId().toString();
  const reporterId = new mongoose.Types.ObjectId().toString();
  const otherMemberId = new mongoose.Types.ObjectId().toString();
  const outsiderId = new mongoose.Types.ObjectId().toString();

  const project = {
    owner: ownerId,
    members: [
      { user: ownerId, role: PROJECT_ROLES.OWNER },
      { user: leadId, role: PROJECT_ROLES.LEAD },
      { user: reporterId, role: PROJECT_ROLES.MEMBER },
      { user: otherMemberId, role: PROJECT_ROLES.MEMBER },
    ],
  };

  const issue = {
    reporter: reporterId,
  };

  test('isProjectMember and canDeleteIssue enforce project-level issue permissions', () => {
    expect(isProjectMember(project, reporterId)).toBe(true);
    expect(isProjectMember(project, outsiderId)).toBe(false);

    expect(canDeleteIssue(project, issue, { _id: ownerId, role: SYSTEM_ROLES.MEMBER })).toBe(true);
    expect(canDeleteIssue(project, issue, { _id: leadId, role: SYSTEM_ROLES.MEMBER })).toBe(true);
    expect(canDeleteIssue(project, issue, { _id: reporterId, role: SYSTEM_ROLES.MEMBER })).toBe(true);
    expect(canDeleteIssue(project, issue, { _id: otherMemberId, role: SYSTEM_ROLES.MEMBER })).toBe(false);
    expect(canDeleteIssue(project, issue, { _id: outsiderId, role: SYSTEM_ROLES.ADMIN })).toBe(true);
  });

  test('issue Zod validators enforce payload, enum, and query rules', () => {
    const validCreate = createIssueSchema.safeParse({
      params: { projectId: ownerId },
      body: {
        title: 'Fix login redirect bug',
        type: ISSUE_TYPES.BUG,
        priority: ISSUE_PRIORITIES.HIGH,
      },
    });
    expect(validCreate.success).toBe(true);
    expect(validCreate.data.body.status).toBe(ISSUE_STATUSES.TODO);

    const invalidType = createIssueSchema.safeParse({
      params: { projectId: ownerId },
      body: { title: 'Test', type: 'epic' },
    });
    expect(invalidType.success).toBe(false);

    const emptyUpdate = updateIssueSchema.safeParse({
      params: { issueId: ownerId },
      body: {},
    });
    expect(emptyUpdate.success).toBe(false);

    const listQuery = listProjectIssuesSchema.safeParse({
      params: { projectId: ownerId },
      query: { page: '2', limit: '10', sort: 'priority_desc' },
    });
    expect(listQuery.success).toBe(true);
    expect(listQuery.data.query.page).toBe(2);
    expect(listQuery.data.query.limit).toBe(10);
  });
});
