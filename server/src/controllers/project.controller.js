const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const projectService = require('../services/project.service');

const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.body, req.user);
  return ApiResponse.send(res, 201, 'Project created successfully', { project });
});

const listProjects = asyncHandler(async (req, res) => {
  const projects = await projectService.listProjects(req.user, req.query);
  return ApiResponse.send(res, 200, 'Projects fetched successfully', { projects });
});

const getProject = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(req.params.projectId, req.user);
  return ApiResponse.send(res, 200, 'Project fetched successfully', { project });
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(
    req.params.projectId,
    req.body,
    req.user
  );
  return ApiResponse.send(res, 200, 'Project updated successfully', { project });
});

const deleteProject = asyncHandler(async (req, res) => {
  await projectService.deleteProject(req.params.projectId, req.user);
  return ApiResponse.send(res, 200, 'Project deleted successfully', null);
});

const addMember = asyncHandler(async (req, res) => {
  const project = await projectService.addProjectMember(
    req.params.projectId,
    req.body,
    req.user
  );
  return ApiResponse.send(res, 200, 'Member added successfully', { project });
});

const removeMember = asyncHandler(async (req, res) => {
  const project = await projectService.removeProjectMember(
    req.params.projectId,
    req.params.userId,
    req.user
  );
  return ApiResponse.send(res, 200, 'Member removed successfully', { project });
});

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
};
