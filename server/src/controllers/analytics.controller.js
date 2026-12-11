const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const analyticsService = require('../services/analytics.service');

const getOverview = asyncHandler(async (req, res) => {
  const overview = await analyticsService.getAnalyticsOverview(req.user, req.query);
  return ApiResponse.send(res, 200, 'Analytics overview fetched successfully', overview);
});

const getProjectHealth = asyncHandler(async (req, res) => {
  const health = await analyticsService.getProjectHealth(req.params.projectId, req.user);
  return ApiResponse.send(res, 200, 'Project health fetched successfully', health);
});

module.exports = {
  getOverview,
  getProjectHealth,
};
