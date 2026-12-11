const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const issueService = require('../services/issue.service');

const createIssue = asyncHandler(async (req, res) => {
  const issue = await issueService.createIssue(req.params.projectId, req.body, req.user);
  return ApiResponse.send(res, 201, 'Issue created successfully', { issue });
});

const listProjectIssues = asyncHandler(async (req, res) => {
  const { issues, meta } = await issueService.listProjectIssues(
    req.params.projectId,
    req.query,
    req.user
  );
  return ApiResponse.send(res, 200, 'Project issues fetched successfully', { issues }, meta);
});

const listMyIssues = asyncHandler(async (req, res) => {
  const { issues, meta } = await issueService.listMyIssues(req.query, req.user);
  return ApiResponse.send(res, 200, 'Assigned issues fetched successfully', { issues }, meta);
});

const getIssue = asyncHandler(async (req, res) => {
  const issue = await issueService.getIssueById(req.params.issueId, req.user);
  return ApiResponse.send(res, 200, 'Issue fetched successfully', { issue });
});

const updateIssue = asyncHandler(async (req, res) => {
  const issue = await issueService.updateIssue(req.params.issueId, req.body, req.user);
  return ApiResponse.send(res, 200, 'Issue updated successfully', { issue });
});

const deleteIssue = asyncHandler(async (req, res) => {
  await issueService.deleteIssue(req.params.issueId, req.user);
  return ApiResponse.send(res, 200, 'Issue deleted successfully', null);
});

module.exports = {
  createIssue,
  listProjectIssues,
  listMyIssues,
  getIssue,
  updateIssue,
  deleteIssue,
};
