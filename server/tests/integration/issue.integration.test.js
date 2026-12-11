const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Project = require('../../src/models/Project');
const Issue = require('../../src/models/Issue');
const {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  PROJECT_ROLES,
  PROJECT_STATUSES,
} = require('../../src/utils/constants');

describe('Issue Management Integration Tests', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterEach(async () => {
    await Issue.deleteMany({});
    await Project.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  const registerAgent = async (name, email) => {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    return { agent, user: res.body.data.user };
  };

  const setupProjectWithTeam = async () => {
    const { agent: ownerAgent, user: owner } = await registerAgent('Owner', 'owner@example.com');
    const { agent: leadAgent, user: lead } = await registerAgent('Lead', 'lead@example.com');
    const { agent: memberAgent, user: member } = await registerAgent('Member', 'member@example.com');
    const { agent: outsiderAgent, user: outsider } = await registerAgent(
      'Outsider',
      'outsider@example.com'
    );

    const projectRes = await ownerAgent.post('/api/v1/projects').send({
      name: 'IssueSphere App',
      key: 'ISS',
    });
    const project = projectRes.body.data.project;

    await ownerAgent
      .post(`/api/v1/projects/${project.id}/members`)
      .send({ userId: lead.id, role: PROJECT_ROLES.LEAD });

    await ownerAgent
      .post(`/api/v1/projects/${project.id}/members`)
      .send({ userId: member.id, role: PROJECT_ROLES.MEMBER });

    return {
      project,
      ownerAgent,
      owner,
      leadAgent,
      lead,
      memberAgent,
      member,
      outsiderAgent,
      outsider,
    };
  };

  test('requires authentication for issue endpoints', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    expect((await request(app).get('/api/v1/issues/my')).status).toBe(401);
    expect((await request(app).get(`/api/v1/projects/${fakeId}/issues`)).status).toBe(401);
  });

  test('creates issues with sequential keys, validates assignee membership, and blocks archived projects', async () => {
    const { project, ownerAgent, member, outsider } = await setupProjectWithTeam();

    const first = await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Implement auth cookie',
      type: ISSUE_TYPES.FEATURE,
      priority: ISSUE_PRIORITIES.HIGH,
      assignee: member.id,
    });

    expect(first.status).toBe(201);
    expect(first.body.data.issue.issueKey).toBe('ISS-1');
    expect(first.body.data.issue.assignee.id).toBe(member.id);

    const second = await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Fix mobile navbar overflow',
      type: ISSUE_TYPES.BUG,
      priority: ISSUE_PRIORITIES.CRITICAL,
    });
    expect(second.status).toBe(201);
    expect(second.body.data.issue.issueKey).toBe('ISS-2');

    // Non-member cannot be assigned
    const badAssignee = await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Assign outsider',
      assignee: outsider.id,
    });
    expect(badAssignee.status).toBe(400);

    // Archived project blocks new issues
    await ownerAgent
      .patch(`/api/v1/projects/${project.id}`)
      .send({ status: PROJECT_STATUSES.ARCHIVED });

    const archivedCreate = await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Blocked issue',
    });
    expect(archivedCreate.status).toBe(400);
  });

  test('filters, searches, sorts, and paginates project issues and my issues', async () => {
    const { project, ownerAgent, memberAgent, member } = await setupProjectWithTeam();

    await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Low priority cleanup',
      type: ISSUE_TYPES.TASK,
      priority: ISSUE_PRIORITIES.LOW,
      status: ISSUE_STATUSES.TODO,
    });
    await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Critical auth crash',
      type: ISSUE_TYPES.BUG,
      priority: ISSUE_PRIORITIES.CRITICAL,
      status: ISSUE_STATUSES.IN_PROGRESS,
      assignee: member.id,
    });
    await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Medium feature toggle',
      type: ISSUE_TYPES.FEATURE,
      priority: ISSUE_PRIORITIES.MEDIUM,
      status: ISSUE_STATUSES.DONE,
      assignee: member.id,
    });

    const prioritySorted = await ownerAgent.get(
      `/api/v1/projects/${project.id}/issues?sort=priority_desc&limit=2&page=1`
    );
    expect(prioritySorted.status).toBe(200);
    expect(prioritySorted.body.data.issues).toHaveLength(2);
    expect(prioritySorted.body.data.issues[0].priority).toBe(ISSUE_PRIORITIES.CRITICAL);
    expect(prioritySorted.body.meta.total).toBe(3);
    expect(prioritySorted.body.meta.totalPages).toBe(2);

    const searchBug = await ownerAgent.get(
      `/api/v1/projects/${project.id}/issues?search=crash&status=in_progress`
    );
    expect(searchBug.body.data.issues).toHaveLength(1);
    expect(searchBug.body.data.issues[0].issueKey).toBe('ISS-2');

    const unassigned = await ownerAgent.get(
      `/api/v1/projects/${project.id}/issues?assignee=unassigned`
    );
    expect(unassigned.body.data.issues).toHaveLength(1);
    expect(unassigned.body.data.issues[0].issueKey).toBe('ISS-1');

    const myIssues = await memberAgent.get('/api/v1/issues/my?status=in_progress');
    expect(myIssues.status).toBe(200);
    expect(myIssues.body.data.issues).toHaveLength(1);
    expect(myIssues.body.data.issues[0].issueKey).toBe('ISS-2');
  });

  test('enforces issue update, delete permissions, and cascade deletion on project delete', async () => {
    const { project, ownerAgent, leadAgent, memberAgent, outsiderAgent, member } =
      await setupProjectWithTeam();

    const createdByOwner = await ownerAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Owner reported issue',
    });
    const ownerIssueId = createdByOwner.body.data.issue.id;

    const createdByMember = await memberAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Member reported issue',
    });
    const memberIssueId = createdByMember.body.data.issue.id;

    // Outsider cannot read or update
    expect((await outsiderAgent.get(`/api/v1/issues/${ownerIssueId}`)).status).toBe(403);
    expect(
      (
        await outsiderAgent
          .patch(`/api/v1/issues/${ownerIssueId}`)
          .send({ status: ISSUE_STATUSES.DONE })
      ).status
    ).toBe(403);

    // Member can update status/assignee on project issues
    const memberUpdate = await memberAgent
      .patch(`/api/v1/issues/${ownerIssueId}`)
      .send({ status: ISSUE_STATUSES.IN_REVIEW, assignee: member.id });
    expect(memberUpdate.status).toBe(200);
    expect(memberUpdate.body.data.issue.status).toBe(ISSUE_STATUSES.IN_REVIEW);

    // Non-reporter member cannot delete owner's issue, but can delete own issue
    expect((await memberAgent.delete(`/api/v1/issues/${ownerIssueId}`)).status).toBe(403);
    expect((await memberAgent.delete(`/api/v1/issues/${memberIssueId}`)).status).toBe(200);

    // Removing a member automatically unassigns their issues in that project
    await ownerAgent.delete(`/api/v1/projects/${project.id}/members/${member.id}`);
    const refreshedIssue = await ownerAgent.get(`/api/v1/issues/${ownerIssueId}`);
    expect(refreshedIssue.body.data.issue.assignee).toBeNull();

    // Lead can delete remaining issue, or cascade delete removes all project issues
    const extraIssue = await leadAgent.post(`/api/v1/projects/${project.id}/issues`).send({
      title: 'Cascade target',
    });
    expect(extraIssue.status).toBe(201);

    expect(await Issue.countDocuments({ project: project.id })).toBe(2);

    const deleteProjectRes = await ownerAgent.delete(`/api/v1/projects/${project.id}`);
    expect(deleteProjectRes.status).toBe(200);
    expect(await Issue.countDocuments({ project: project.id })).toBe(0);
  });
});
