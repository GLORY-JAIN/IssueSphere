const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const createLimiter = (max, windowMs, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.isTest,
    message: {
      success: false,
      message,
    },
  });

const authLimiter = createLimiter(
  20,
  15 * 60 * 1000,
  'Too many authentication attempts. Please try again later.'
);

const apiLimiter = createLimiter(
  300,
  15 * 60 * 1000,
  'Too many requests. Please slow down and try again.'
);

module.exports = {
  authLimiter,
  apiLimiter,
};
