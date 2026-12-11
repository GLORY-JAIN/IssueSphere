const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Project = require('../../src/models/Project');
const Issue = require('../../src/models/Issue');
const { PROJECT_ROLES, SYSTEM_ROLES } = require('../../src/utils/constants');

describe('Global Search API Integration Tests', () => {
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
    if (mongoServer) {
      await mongoServer.stop();
    }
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

  test('requires authentication and validates search query parameters', async () => {
    expect((await request(app).get('/api/v1/search?q=auth')).status).toBe(401);

    const { agent } = await registerAgent('User', 'user@example.com');
    expect((await agent.get('/api/v1/search')).status).toBe(400);
    expect((await agent.get('/api/v1/search?q=%20%20')).status).toBe(400);
    expect((await agent.get('/api/v1/search?q[$ne]=1')).status).toBe(400);
    expect((await agent.get('/api/v1/search?q=auth&limit=50')).status).toBe(400);
  });

  test('returns matching projects and issues scoped strictly by project permissions and limit', async () => {
    const { agent: ownerAgent } = await registerAgent('Owner', 'owner@example.com');
    const { agent: memberAgent, user: member } = await registerAgent('Member', 'member@example.com');
    const { agent: adminAgent } = await registerAgent('Admin', 'admin@example.com', true);

    const projA = (
      await ownerAgent.post('/api/v1/projects').send({ name: 'Alpha Auth', key: 'ALP' })
    ).body.data.project;

    await ownerAgent
      .post(`/api/v1/projects/${projA.id}/members`)
      .send({ userId: member.id, role: PROJECT_ROLES.MEMBER });

    const projB = (
      await ownerAgent.post('/api/v1/projects').send({ name: 'Secret Vault', key: 'SEC' })
    ).body.data.project;

    await ownerAgent.post(`/api/v1/projects/${projA.id}/issues`).send({
      title: 'Fix auth cookie expiry',
    });
    await ownerAgent.post(`/api/v1/projects/${projA.id}/issues`).send({
      title: 'Add auth telemetry',
    });
    await ownerAgent.post(`/api/v1/projects/${projB.id}/issues`).send({
      title: 'Secret auth key rotation',
    });

    // Member sees Alpha Auth and its 2 issues, never Secret Vault
    const memberAuthSearch = await memberAgent.get('/api/v1/search?q=auth');
    expect(memberAuthSearch.status).toBe(200);
    expect(memberAuthSearch.body.data.projects).toHaveLength(1);
    expect(memberAuthSearch.body.data.projects[0].key).toBe('ALP');
    expect(memberAuthSearch.body.data.issues).toHaveLength(2);
    expect(
      memberAuthSearch.body.data.issues.every((item) => item.project.key === 'ALP')
    ).toBe(true);

    const memberSecretSearch = await memberAgent.get('/api/v1/search?q=secret');
    expect(memberSecretSearch.status).toBe(200);
    expect(memberSecretSearch.body.data.projects).toHaveLength(0);
    expect(memberSecretSearch.body.data.issues).toHaveLength(0);

    // Limit parameter respected
    const limitedSearch = await ownerAgent.get('/api/v1/search?q=auth&limit=1');
    expect(limitedSearch.status).toBe(200);
    expect(limitedSearch.body.data.issues).toHaveLength(1);

    // System admin sees restricted project and issue
    const adminSearch = await adminAgent.get('/api/v1/search?q=secret');
    expect(adminSearch.status).toBe(200);
    expect(adminSearch.body.data.projects).toHaveLength(1);
    expect(adminSearch.body.data.issues).toHaveLength(1);
  });
});
