const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.searchUsers(req.query.search);
  return ApiResponse.send(res, 200, 'Users fetched successfully', { users });
});

module.exports = {
  listUsers,
};
