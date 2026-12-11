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
  SYSTEM_ROLES,
} = require('../../src/utils/constants');

describe('Dashboard Summary & Aggregation Integration Tests', () => {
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

  const registerAgent = async (name, email, makeAdmin = false) => {
    const agent = request.agent(app);
    const password = 'Password123';
    const res = await agent.post('/api/v1/auth/register').send({ name, email, password });

    if (makeAdmin) {
      await User.findByIdAndUpdate(res.body.data.user.id, { role: SYSTEM_ROLES.ADMIN });
      await agent.post('/api/v1/auth/login').send({ email, password });
    }

    return { agent, user: res.body.data.user };
  };

  test('requires authentication for GET /api/v1/dashboard/summary', async () => {
    const res = await request(app).get('/api/v1/dashboard/summary');
    expect(res.status).toBe(401);
  });

  test('returns zeroed summary when user has no accessible projects', async () => {
    const { agent } = await registerAgent('New User', 'new@example.com');
    const res = await agent.get('/api/v1/dashboard/summary');

    expect(res.status).toBe(200);
    expect(res.body.data.overview).toEqual({
      totalProjects: 0,
      activeProjects: 0,
      archivedProjects: 0,
      totalIssues: 0,
      assignedIssues: 0,
      unassignedIssues: 0,
      overdueIssues: 0,
      myAssignedIssues: 0,
    });
    expect(res.body.data.projectStats).toEqual([]);
  });

  test('aggregates stats, overdue counts, distributions, and enforces project-level permissions', async () => {
    const { agent: ownerAgent, user: owner } = await registerAgent('Owner', 'owner@example.com');
    const { agent: memberAgent, user: member } = await registerAgent('Member', 'member@example.com');
    const { agent: adminAgent } = await registerAgent('Admin', 'admin@example.com', true);

    // Project A (member has access)
    const projARes = await ownerAgent.post('/api/v1/projects').send({
      name: 'Alpha Tracker',
      key: 'ALP',
    });
    const projA = projARes.body.data.project;

    await ownerAgent
      .post(`/api/v1/projects/${projA.id}/members`)
      .send({ userId: member.id, role: PROJECT_ROLES.MEMBER });

    // Project B (owner only, archived, member has NO access)
    const projBRes = await ownerAgent.post('/api/v1/projects').send({
      name: 'Private Archive',
      key: 'PRV',
    });
    const projB = projBRes.body.data.project;

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Project A issues:
    // 1. Overdue, assigned to member, critical, in_progress
    await ownerAgent.post(`/api/v1/projects/${projA.id}/issues`).send({
      title: 'Overdue critical bug',
      type: ISSUE_TYPES.BUG,
      priority: ISSUE_PRIORITIES.CRITICAL,
      status: ISSUE_STATUSES.IN_PROGRESS,
      assignee: member.id,
      dueDate: yesterday,
    });
    // 2. Past dueDate but DONE (should NOT count as overdue), assigned to owner
    await ownerAgent.post(`/api/v1/projects/${projA.id}/issues`).send({
      title: 'Completed past task',
      type: ISSUE_TYPES.TASK,
      priority: ISSUE_PRIORITIES.MEDIUM,
      status: ISSUE_STATUSES.DONE,
      assignee: owner.id,
      dueDate: yesterday,
    });
    // 3. Unassigned, upcoming dueDate, todo, low
    await ownerAgent.post(`/api/v1/projects/${projA.id}/issues`).send({
      title: 'Backlog task',
      type: ISSUE_TYPES.FEATURE,
      priority: ISSUE_PRIORITIES.LOW,
      status: ISSUE_STATUSES.TODO,
      dueDate: tomorrow,
    });

    // Project B issue (isolated from member)
    await ownerAgent.post(`/api/v1/projects/${projB.id}/issues`).send({
      title: 'Secret B issue',
      priority: ISSUE_PRIORITIES.HIGH,
      status: ISSUE_STATUSES.IN_REVIEW,
    });
    await ownerAgent
      .patch(`/api/v1/projects/${projB.id}`)
      .send({ status: PROJECT_STATUSES.ARCHIVED });

    // Member sees only Project A (3 issues)
    const memberSummary = await memberAgent.get('/api/v1/dashboard/summary');
    expect(memberSummary.status).toBe(200);
    expect(memberSummary.body.data.overview).toEqual({
      totalProjects: 1,
      activeProjects: 1,
      archivedProjects: 0,
      totalIssues: 3,
      assignedIssues: 2,
      unassignedIssues: 1,
      overdueIssues: 1,
      myAssignedIssues: 1,
    });
    expect(memberSummary.body.data.byStatus).toEqual({
      todo: 1,
      in_progress: 1,
      in_review: 0,
      done: 1,
    });
    expect(memberSummary.body.data.byPriority).toEqual({
      low: 1,
      medium: 1,
      high: 0,
      critical: 1,
    });
    expect(memberSummary.body.data.myTasks).toHaveLength(1);
    expect(memberSummary.body.data.myTasks[0].issueKey).toBe('ALP-1');
    expect(memberSummary.body.data.overdueIssues).toHaveLength(1);
    expect(memberSummary.body.data.projectStats).toHaveLength(1);
    expect(memberSummary.body.data.projectStats[0]).toMatchObject({
      key: 'ALP',
      totalIssues: 3,
      doneIssues: 1,
      openIssues: 2,
      overdueIssues: 1,
      completionRate: 33,
      currentUserRole: PROJECT_ROLES.MEMBER,
    });

    // Owner sees both Project A and Project B (4 issues total)
    const ownerSummary = await ownerAgent.get('/api/v1/dashboard/summary');
    expect(ownerSummary.body.data.overview.totalProjects).toBe(2);
    expect(ownerSummary.body.data.overview.activeProjects).toBe(1);
    expect(ownerSummary.body.data.overview.archivedProjects).toBe(1);
    expect(ownerSummary.body.data.overview.totalIssues).toBe(4);

    // System admin sees all projects & issues
    const adminSummary = await adminAgent.get('/api/v1/dashboard/summary');
    expect(adminSummary.body.data.overview.totalProjects).toBe(2);
    expect(adminSummary.body.data.overview.totalIssues).toBe(4);
  });
});
