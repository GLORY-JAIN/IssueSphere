const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../../src/models/User');
const { parseExpiresInToMs } = require('../../src/services/auth.service');
const { registerSchema, loginSchema } = require('../../src/validators/auth.validator');
const { SYSTEM_ROLES } = require('../../src/utils/constants');

describe('Auth & User Unit Tests', () => {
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

  test('parseExpiresInToMs parses s, m, h, d units accurately', () => {
    expect(parseExpiresInToMs('30s')).toBe(30 * 1000);
    expect(parseExpiresInToMs('15m')).toBe(15 * 60 * 1000);
    expect(parseExpiresInToMs('2h')).toBe(2 * 60 * 60 * 1000);
    expect(parseExpiresInToMs('7d')).toBe(7 * 24 * 60 * 60 * 1000);
  });

  test('User model hashes password with bcrypt and hides sensitive fields in toSafeJSON', async () => {
    const rawPassword = 'Password123';
    const user = await User.create({
      name: 'Alice Dev',
      email: 'alice@example.com',
      password: rawPassword,
    });

    expect(user.password).not.toBe(rawPassword);
    expect(user.password.startsWith('$2b$')).toBe(true);
    expect(user.role).toBe(SYSTEM_ROLES.MEMBER);

    expect(await user.comparePassword(rawPassword)).toBe(true);
    expect(await user.comparePassword('WrongPassword1')).toBe(false);

    const safe = user.toSafeJSON();
    expect(safe.password).toBeUndefined();
    expect(safe.__v).toBeUndefined();
    expect(safe.email).toBe('alice@example.com');
  });

  test('Zod validators enforce registration and login rules', () => {
    const badRegister = registerSchema.safeParse({
      body: { name: 'A', email: 'not-an-email', password: 'short' },
    });
    expect(badRegister.success).toBe(false);

    const goodRegister = registerSchema.safeParse({
      body: { name: 'Bob Builder', email: 'BOB@Example.com', password: 'Password1' },
    });
    expect(goodRegister.success).toBe(true);
    expect(goodRegister.data.body.email).toBe('bob@example.com');

    const badLogin = loginSchema.safeParse({
      body: { email: 'bob@example.com', password: '' },
    });
    expect(badLogin.success).toBe(false);
  });
});
