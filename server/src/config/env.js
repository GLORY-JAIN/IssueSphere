const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

if (nodeEnv !== 'test') {
  if (!process.env.MONGODB_URI) {
    throw new Error('Missing required environment variable: MONGODB_URI');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    throw new Error('Missing or weak JWT_SECRET environment variable (min 16 characters)');
  }
}

const parseOrigins = (rawValue) =>
  String(rawValue || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin && origin !== '*');

const configuredOrigins = parseOrigins(process.env.CLIENT_URL || 'http://localhost:5173');
const devFallbackOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];

const corsOrigins = isProduction
  ? configuredOrigins
  : Array.from(new Set([...configuredOrigins, ...devFallbackOrigins]));

const env = Object.freeze({
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: configuredOrigins[0] || 'http://localhost:5173',
  corsOrigins,
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,
});

module.exports = env;
