const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Project = require('../../src/models/Project');
const { PROJECT_ROLES, PROJECT_STATUSES, SYSTEM_ROLES } = require('../../src/utils/constants');

describe('Project CRUD & Role Management Integration Tests', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterEach(async () => {
    await Project.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  const registerAndLoginAgent = async ({ name, email, password = 'Password123', makeAdmin = false }) => {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send({ name, email, password });

    if (makeAdmin) {
      await User.findByIdAndUpdate(res.body.data.user.id, { role: SYSTEM_ROLES.ADMIN });
      await agent.post('/api/v1/auth/login').send({ email, password });
    }

    return { agent, user: res.body.data.user };
  };

  test('requires authentication for project endpoints', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(401);
  });

  test('creates project with uppercase key, sets owner role, and rejects duplicate keys', async () => {
    const { agent, user } = await registerAndLoginAgent({
      name: 'Owner User',
      email: 'owner@example.com',
    });

    const createRes = await agent.post('/api/v1/projects').send({
      name: 'IssueSphere Core',
      key: 'iss',
      description: 'Core tracking workspace',
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.project.key).toBe('ISS');
    expect(createRes.body.data.project.owner.id).toBe(user.id);
    expect(createRes.body.data.project.currentUserRole).toBe(PROJECT_ROLES.OWNER);
    expect(createRes.body.data.project.members).toHaveLength(1);
    expect(createRes.body.data.project.members[0].role).toBe(PROJECT_ROLES.OWNER);

    const dupRes = await agent.post('/api/v1/projects').send({
      name: 'Duplicate Key',
      key: 'ISS',
    });
    expect(dupRes.status).toBe(409);
  });

  test('lists only accessible projects with status/search filters and allows admin override', async () => {
    const { agent: ownerAgent } = await registerAndLoginAgent({
      name: 'Alice',
      email: 'alice@example.com',
    });
    const { agent: otherAgent } = await registerAndLoginAgent({
      name: 'Bob',
      email: 'bob@example.com',
    });
    const { agent: adminAgent } = await registerAndLoginAgent({
      name: 'SysAdmin',
      email: 'admin@example.com',
      makeAdmin: true,
    });

    const p1 = await ownerAgent.post('/api/v1/projects').send({ name: 'Alpha API', key: 'ALP' });
    const p2 = await ownerAgent.post('/api/v1/projects').send({ name: 'Beta Web', key: 'BET' });
    await ownerAgent
      .patch(`/api/v1/projects/${p1.body.data.project.id}`)
      .send({ status: PROJECT_STATUSES.ARCHIVED });

    const ownerAll = await ownerAgent.get('/api/v1/projects');
    expect(ownerAll.body.data.projects).toHaveLength(2);

    const ownerArchived = await ownerAgent.get('/api/v1/projects?status=archived&search=alp');
    expect(ownerArchived.body.data.projects).toHaveLength(1);
    expect(ownerArchived.body.data.projects[0].key).toBe('ALP');

    const otherList = await otherAgent.get('/api/v1/projects');
    expect(otherList.body.data.projects).toHaveLength(0);

    const adminList = await adminAgent.get('/api/v1/projects');
    expect(adminList.body.data.projects).toHaveLength(2);

    const sortedByName = await ownerAgent.get('/api/v1/projects?sort=name_asc');
    expect(sortedByName.body.data.projects.map((p) => p.key)).toEqual(['ALP', 'BET']);

    // Create an issue in active Beta Web and verify real issueStats on detail
    const issueRes = await ownerAgent
      .post(`/api/v1/projects/${p2.body.data.project.id}/issues`)
      .send({ title: 'Track real stats', status: 'in_progress' });
    expect(issueRes.status).toBe(201);

    const p2Detail = await ownerAgent.get(`/api/v1/projects/${p2.body.data.project.id}`);
    expect(p2Detail.status).toBe(200);
    expect(p2Detail.body.data.project.issueStats).toEqual({
      total: 1,
      todo: 0,
      inProgress: 1,
      inReview: 0,
      done: 0,
      open: 1,
    });
  });

  test('enforces owner, lead, member, and non-member permissions across project and member endpoints', async () => {
    const { agent: ownerAgent, user: owner } = await registerAndLoginAgent({
      name: 'Owner',
      email: 'owner@example.com',
    });
    const { agent: leadAgent, user: lead } = await registerAndLoginAgent({
      name: 'Lead',
      email: 'lead@example.com',
    });
    const { agent: memberAgent, user: member } = await registerAndLoginAgent({
      name: 'Member',
      email: 'member@example.com',
    });
    const { agent: outsiderAgent } = await registerAndLoginAgent({
      name: 'Outsider',
      email: 'outsider@example.com',
    });

    const created = await ownerAgent.post('/api/v1/projects').send({
      name: 'Platform',
      key: 'PLT',
    });
    const projectId = created.body.data.project.id;

    // Non-member blocked
    const outsiderRead = await outsiderAgent.get(`/api/v1/projects/${projectId}`);
    expect(outsiderRead.status).toBe(403);

    // Owner adds lead and member
    const addLeadRes = await ownerAgent
      .post(`/api/v1/projects/${projectId}/members`)
      .send({ email: lead.email, role: PROJECT_ROLES.LEAD });
    expect(addLeadRes.status).toBe(200);
    expect(addLeadRes.body.data.project.members).toHaveLength(2);

    const addMemberRes = await ownerAgent
      .post(`/api/v1/projects/${projectId}/members`)
      .send({ userId: member.id, role: PROJECT_ROLES.MEMBER });
    expect(addMemberRes.status).toBe(200);
    expect(addMemberRes.body.data.project.members).toHaveLength(3);

    // Member can read but cannot update or delete
    const memberRead = await memberAgent.get(`/api/v1/projects/${projectId}`);
    expect(memberRead.status).toBe(200);
    expect(memberRead.body.data.project.currentUserRole).toBe(PROJECT_ROLES.MEMBER);

    const memberPatch = await memberAgent
      .patch(`/api/v1/projects/${projectId}`)
      .send({ name: 'Hacked' });
    expect(memberPatch.status).toBe(403);

    const memberDelete = await memberAgent.delete(`/api/v1/projects/${projectId}`);
    expect(memberDelete.status).toBe(403);

    // Lead can update project and remove a member, but cannot remove owner or delete project
    const leadPatch = await leadAgent
      .patch(`/api/v1/projects/${projectId}`)
      .send({ name: 'Platform v2' });
    expect(leadPatch.status).toBe(200);
    expect(leadPatch.body.data.project.name).toBe('Platform v2');

    const leadRemoveOwner = await leadAgent.delete(
      `/api/v1/projects/${projectId}/members/${owner.id}`
    );
    expect(leadRemoveOwner.status).toBe(400);

    const leadRemoveMember = await leadAgent.delete(
      `/api/v1/projects/${projectId}/members/${member.id}`
    );
    expect(leadRemoveMember.status).toBe(200);
    expect(leadRemoveMember.body.data.project.members).toHaveLength(2);

    const leadDeleteProject = await leadAgent.delete(`/api/v1/projects/${projectId}`);
    expect(leadDeleteProject.status).toBe(403);

    // Owner deletes project
    const ownerDelete = await ownerAgent.delete(`/api/v1/projects/${projectId}`);
    expect(ownerDelete.status).toBe(200);

    const afterDelete = await ownerAgent.get(`/api/v1/projects/${projectId}`);
    expect(afterDelete.status).toBe(404);
  });

  test('GET /api/v1/users searches active users without exposing passwords', async () => {
    const { agent } = await registerAndLoginAgent({
      name: 'Alice Search',
      email: 'alice.search@example.com',
    });

    const res = await agent.get('/api/v1/users?search=alice');
    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(1);
    expect(res.body.data.users[0].email).toBe('alice.search@example.com');
    expect(res.body.data.users[0].password).toBeUndefined();

    const injectionRes = await agent.get('/api/v1/users?search[$ne]=alice');
    expect(injectionRes.status).toBe(400);
  });
});
