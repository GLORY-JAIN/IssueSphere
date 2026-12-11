const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { AUTH_COOKIE_NAME, SYSTEM_ROLES } = require('../../src/utils/constants');

describe('Auth API Integration Tests', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  const validUserPayload = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'Password123',
  };

  test('GET /api/v1/health returns 200 and connected status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  test('POST /api/v1/auth/register creates user, sets HttpOnly cookie, and hides sensitive data', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validUserPayload, role: SYSTEM_ROLES.ADMIN });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('jane@example.com');
    expect(res.body.data.user.role).toBe(SYSTEM_ROLES.MEMBER);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.token).toBeUndefined();

    const setCookieHeader = res.headers['set-cookie'];
    expect(setCookieHeader).toBeDefined();
    expect(setCookieHeader[0]).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(setCookieHeader[0]).toContain('HttpOnly');
  });

  test('POST /api/v1/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/v1/auth/register').send(validUserPayload);
    const res = await request(app).post('/api/v1/auth/register').send(validUserPayload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.errors[0].field).toBe('email');
  });

  test('POST /api/v1/auth/login succeeds with valid credentials and sets HttpOnly cookie', async () => {
    await request(app).post('/api/v1/auth/register').send(validUserPayload);

    const res = await request(app).post('/api/v1/auth/login').send({
      email: validUserPayload.email,
      password: validUserPayload.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(validUserPayload.email);
    expect(res.body.data.token).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
  });

  test('POST /api/v1/auth/login rejects incorrect password with 401', async () => {
    await request(app).post('/api/v1/auth/register').send(validUserPayload);

    const res = await request(app).post('/api/v1/auth/login').send({
      email: validUserPayload.email,
      password: 'WrongPassword123',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Protected route GET /api/v1/auth/me works with valid cookie and logout clears session', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send(validUserPayload);

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(validUserPayload.email);

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogoutRes = await agent.get('/api/v1/auth/me');
    expect(afterLogoutRes.status).toBe(401);
  });

  test('Protected route rejects missing, invalid, and expired JWT tokens with 401', async () => {
    const noTokenRes = await request(app).get('/api/v1/auth/me');
    expect(noTokenRes.status).toBe(401);

    const invalidTokenRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=not.a.valid.jwt`]);
    expect(invalidTokenRes.status).toBe(401);

    const user = await User.create(validUserPayload);
    const expiredToken = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${expiredToken}`]);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });

  test('CORS allows http://localhost:5173 and http://127.0.0.1:5173 preflight and credentialed requests without wildcards', async () => {
    const localhostPreflight = await request(app)
      .options('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');

    expect(localhostPreflight.status).toBe(204);
    expect(localhostPreflight.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(localhostPreflight.headers['access-control-allow-credentials']).toBe('true');

    const loopbackPreflight = await request(app)
      .options('/api/v1/auth/register')
      .set('Origin', 'http://127.0.0.1:5173')
      .set('Access-Control-Request-Method', 'POST');

    expect(loopbackPreflight.status).toBe(204);
    expect(loopbackPreflight.headers['access-control-allow-origin']).toBe('http://127.0.0.1:5173');
    expect(loopbackPreflight.headers['access-control-allow-credentials']).toBe('true');

    const disallowedRes = await request(app)
      .options('/api/v1/auth/register')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');

    expect(disallowedRes.headers['access-control-allow-origin']).toBeUndefined();
  });
});
