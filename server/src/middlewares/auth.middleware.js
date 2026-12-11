const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { AUTH_COOKIE_NAME } = require('../utils/constants');

/**
 * Verifies the HttpOnly JWT cookie and attaches the active user to req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.sub);

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid or inactive user session');
  }

  req.user = user;
  next();
});

/**
 * Restricts access to users matching one of the allowed system roles.
 */
const authorizeSystemRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }
  return next();
};

module.exports = {
  authenticate,
  authorizeSystemRoles,
};
