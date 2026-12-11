process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-minimum-32-chars';
process.env.JWT_EXPIRES_IN = '1d';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.MONGOMS_START_TIMEOUT = '30000';
