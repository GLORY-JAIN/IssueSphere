const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const activityService = require('../services/activity.service');

const listRecentActivity = asyncHandler(async (req, res) => {
  const activities = await activityService.listRecentActivity(req.user, req.query);
  return ApiResponse.send(res, 200, 'Recent activity fetched successfully', activities);
});

module.exports = {
  listRecentActivity,
};
