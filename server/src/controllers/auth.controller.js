const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.registerUser(req.body);
  authService.setAuthCookie(res, token);

  return ApiResponse.send(res, 201, 'Registration successful', { user });
});

const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginUser(req.body);
  authService.setAuthCookie(res, token);

  return ApiResponse.send(res, 200, 'Login successful', { user });
});

const logout = asyncHandler(async (_req, res) => {
  authService.clearAuthCookie(res);

  return ApiResponse.send(res, 200, 'Logout successful', null);
});

const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.send(res, 200, 'Authenticated user fetched', {
    user: req.user.toSafeJSON(),
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
};
