const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboard.service');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.user);
  return ApiResponse.send(res, 200, 'Dashboard summary fetched successfully', summary);
});

module.exports = {
  getSummary,
};
