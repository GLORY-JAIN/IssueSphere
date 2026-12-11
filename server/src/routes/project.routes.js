const express = require('express');
const projectController = require('../controllers/project.controller');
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

module.exports = router;
