const express = require('express');
const projectController = require('../controllers/project.controller');
const issueController = require('../controllers/issue.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  projectIdParamSchema,
  listProjectsQuerySchema,
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  removeMemberSchema,
} = require('../validators/project.validator');
const {
  createIssueSchema,
  listProjectIssuesSchema,
} = require('../validators/issue.validator');

const router = express.Router();

router.use(authenticate);

router
  .route('/')
  .get(validate(listProjectsQuerySchema), projectController.listProjects)
  .post(validate(createProjectSchema), projectController.createProject);

router
  .route('/:projectId')
  .get(validate(projectIdParamSchema), projectController.getProject)
  .patch(validate(updateProjectSchema), projectController.updateProject)
  .delete(validate(projectIdParamSchema), projectController.deleteProject);

router.post(
  '/:projectId/members',
  validate(addMemberSchema),
  projectController.addMember
);

router.delete(
  '/:projectId/members/:userId',
  validate(removeMemberSchema),
  projectController.removeMember
);

router
  .route('/:projectId/issues')
  .get(validate(listProjectIssuesSchema), issueController.listProjectIssues)
  .post(validate(createIssueSchema), issueController.createIssue);

module.exports = router;
