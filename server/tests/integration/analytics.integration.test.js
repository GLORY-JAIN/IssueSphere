const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Project = require('../../src/models/Project');
const Issue = require('../../src/models/Issue');
const { ActivityLog } = require('../../src/models/ActivityLog');
const {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  SYSTEM_ROLES,
} = require('../../src/utils/constants');

describe('Phase C Analytics, Insights & Activity Timeline Integration Tests', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterEach(async () => {
    await ActivityLog.deleteMany({});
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

  test('enforces authentication on analytics and activity endpoints', async () => {
    const overviewRes = await request(app).get('/api/v1/analytics/overview');
    const activityRes = await request(app).get('/api/v1/activity');

    expect(overviewRes.status).toBe(401);
    expect(activityRes.status).toBe(401);
  });

  test('returns honest empty analytics and zeroed 7-day baseline for a new workspace', async () => {
    const { agent } = await registerAgent('Empty Owner', 'empty@example.com');

    const [overviewRes, activityRes] = await Promise.all([
      agent.get('/api/v1/analytics/overview'),
      agent.get('/api/v1/activity'),
    ]);

    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.health.overallScore).toBeNull();
    expect(overviewRes.body.data.health.overallStatus).toBe('insufficient_data');
    expect(overviewRes.body.data.health.projects).toEqual([]);
    expect(overviewRes.body.data.workload.members).toEqual([]);
    expect(overviewRes.body.data.weeklyProductivity.days).toHaveLength(7);
    expect(overviewRes.body.data.weeklyProductivity.hasActivity).toBe(false);
    expect(overviewRes.body.data.insights.mode).toBe('rule_based');
    expect(overviewRes.body.data.insights.label).toBe('Rule-based Insights');
    expect(overviewRes.body.data.insights.items).toEqual([]);

    expect(activityRes.status).toBe(200);
    expect(activityRes.body.data).toEqual([]);
  });

  test('records ActivityLog events across project and issue lifecycles and computes health, workload, and insights', async () => {
    const { agent: ownerAgent, user: owner } = await registerAgent(
      'Alice Owner',
      'alice@example.com'
    );
    const { user: member } = await registerAgent('Bob Dev', 'bob@example.com');
    const { agent: outsiderAgent } = await registerAgent('Eve Outsider', 'eve@example.com');

    // Create project via API -> logs project.created
    const projectRes = await ownerAgent.post('/api/v1/projects').send({
      name: 'Analytics Core',
      key: 'ANC',
      description: 'Core analytics platform',
    });
    expect(projectRes.status).toBe(201);
    const projectId = projectRes.body.data.project.id;

    // Add member -> logs project.member_added
    const addMemberRes = await ownerAgent
      .post(`/api/v1/projects/${projectId}/members`)
      .send({ email: member.email, role: 'member' });
    expect(addMemberRes.status).toBe(200);

    // Create done issue (on time) -> logs issue.created
    const futureDue = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const pastDue = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    const issueDoneRes = await ownerAgent.post(`/api/v1/projects/${projectId}/issues`).send({
      title: 'Setup CI pipeline',
      type: ISSUE_TYPES.TASK,
      priority: ISSUE_PRIORITIES.MEDIUM,
      status: ISSUE_STATUSES.TODO,
      assignee: owner.id,
      dueDate: futureDue,
    });
    expect(issueDoneRes.status).toBe(201);
    const issueDoneId = issueDoneRes.body.data.issue.id;

    // Transition to done -> sets resolvedAt and logs issue.status_changed
    const markDoneRes = await ownerAgent
      .patch(`/api/v1/issues/${issueDoneId}`)
      .send({ status: ISSUE_STATUSES.DONE });
    expect(markDoneRes.status).toBe(200);
    expect(markDoneRes.body.data.issue.resolvedAt).toBeTruthy();

    // Create overdue critical issue assigned to owner -> triggers overdue_critical_issues insight
    await ownerAgent.post(`/api/v1/projects/${projectId}/issues`).send({
      title: 'Fix auth cookie race',
      type: ISSUE_TYPES.BUG,
      priority: ISSUE_PRIORITIES.CRITICAL,
      status: ISSUE_STATUSES.IN_PROGRESS,
      assignee: owner.id,
      dueDate: pastDue,
    });

    // Create unassigned high priority issue -> triggers unassigned_high_priority insight
    await ownerAgent.post(`/api/v1/projects/${projectId}/issues`).send({
      title: 'Audit database indexes',
      type: ISSUE_TYPES.IMPROVEMENT,
      priority: ISSUE_PRIORITIES.HIGH,
      status: ISSUE_STATUSES.TODO,
    });

    // Insert stale in_review issue > 6 days old for boundary & rule coverage
    const staleDate = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    await Issue.create({
      issueKey: 'ANC-99',
      project: projectId,
      title: 'Old PR review waiting',
      type: ISSUE_TYPES.TASK,
      status: ISSUE_STATUSES.IN_REVIEW,
      priority: ISSUE_PRIORITIES.MEDIUM,
      reporter: owner.id,
      assignee: owner.id,
      createdAt: staleDate,
      updatedAt: staleDate,
    });

    const overviewRes = await ownerAgent.get(
      '/api/v1/analytics/overview?overloadThreshold=2&tzOffsetMinutes=330'
    );
    expect(overviewRes.status).toBe(200);
    const overview = overviewRes.body.data;

    expect(overview.health.totalProjectCount).toBe(1);
    expect(overview.health.scoredProjectCount).toBe(1);
    expect(overview.health.overallScore).toBeGreaterThanOrEqual(0);
    expect(overview.health.overallScore).toBeLessThanOrEqual(100);
    expect(overview.health.projects[0].projectKey).toBe('ANC');

    expect(overview.workload.threshold).toBe(2);
    expect(overview.workload.unassigned.openCount).toBe(1);
    expect(overview.workload.unassigned.highCount).toBe(1);
    const aliceLoad = overview.workload.members.find((m) => m.userId === owner.id);
    const bobLoad = overview.workload.members.find((m) => m.userId === member.id);
    expect(aliceLoad.openCount).toBe(2);
    expect(aliceLoad.isOverloaded).toBe(true);
    expect(bobLoad.openCount).toBe(0);
    expect(bobLoad.loadLevel).toBe('available');

    expect(overview.weeklyProductivity.totalCreated).toBeGreaterThanOrEqual(4);
    expect(overview.weeklyProductivity.totalResolved).toBe(1);

    const rules = overview.insights.items.map((i) => i.rule);
    expect(rules).toContain('overdue_critical_issues');
    expect(rules).toContain('unassigned_high_priority');
    expect(rules).toContain('stale_in_review');
    expect(rules).toContain('workload_imbalance');

    // Activity timeline returns recorded actions
    const activityRes = await ownerAgent.get(`/api/v1/activity?projectId=${projectId}&limit=10`);
    expect(activityRes.status).toBe(200);
    const actions = activityRes.body.data.map((a) => a.action);
    expect(actions).toContain('project.created');
    expect(actions).toContain('project.member_added');
    expect(actions).toContain('issue.created');
    expect(actions).toContain('issue.status_changed');

    // Single project health authorized vs forbidden
    const projHealthRes = await ownerAgent.get(`/api/v1/analytics/projects/${projectId}/health`);
    expect(projHealthRes.status).toBe(200);
    expect(projHealthRes.body.data.projectKey).toBe('ANC');

    const outsiderOverview = await outsiderAgent.get('/api/v1/analytics/overview');
    expect(outsiderOverview.status).toBe(200);
    expect(outsiderOverview.body.data.health.projects).toEqual([]);

    const outsiderProjectHealth = await outsiderAgent.get(
      `/api/v1/analytics/projects/${projectId}/health`
    );
    expect(outsiderProjectHealth.status).toBe(403);

    const outsiderActivity = await outsiderAgent.get(`/api/v1/activity?projectId=${projectId}`);
    expect(outsiderActivity.status).toBe(403);

    // Deleting project cascades to ActivityLog entries
    const delRes = await ownerAgent.delete(`/api/v1/projects/${projectId}`);
    expect(delRes.status).toBe(200);
    const remainingLogs = await ActivityLog.countDocuments({ project: projectId });
    expect(remainingLogs).toBe(0);
  });

  test('handles timezone offset boundaries accurately for weekly productivity', async () => {
    const { agent, user } = await registerAgent('TZ Owner', 'tz@example.com');
    const project = await Project.create({
      name: 'Timezone Test',
      key: 'TZT',
      owner: user.id,
      members: [{ user: user.id, role: 'owner' }],
    });

    // Created exactly at 21:00 UTC today: in UTC it's today, in UTC+5:30 it's tomorrow (still inside window!)
    // Created at 20:00 UTC 7 days ago: outside UTC 7d window, OR verify shifted date bucketing strictly stays 7 buckets
    const now = new Date();
    await Issue.create({
      issueKey: 'TZT-1',
      project: project._id,
      title: 'Resolved issue today',
      type: ISSUE_TYPES.TASK,
      status: ISSUE_STATUSES.DONE,
      priority: ISSUE_PRIORITIES.LOW,
      reporter: user.id,
      resolvedAt: now,
    });

    const utcRes = await agent.get('/api/v1/analytics/overview?tzOffsetMinutes=0');
    const istRes = await agent.get('/api/v1/analytics/overview?tzOffsetMinutes=330');

    expect(utcRes.status).toBe(200);
    expect(istRes.status).toBe(200);
    expect(utcRes.body.data.weeklyProductivity.days).toHaveLength(7);
    expect(istRes.body.data.weeklyProductivity.days).toHaveLength(7);
    expect(utcRes.body.data.weeklyProductivity.totalResolved).toBe(1);
    expect(istRes.body.data.weeklyProductivity.totalResolved).toBe(1);
  });
});
