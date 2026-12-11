const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const searchService = require('../services/search.service');

const searchWorkspace = asyncHandler(async (req, res) => {
  const results = await searchService.globalSearch(req.user, req.query);
  return ApiResponse.send(res, 200, 'Search results fetched successfully', results);
});

module.exports = {
  searchWorkspace,
};
