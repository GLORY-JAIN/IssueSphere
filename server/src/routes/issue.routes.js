const express = require('express');
const issueController = require('../controllers/issue.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  issueIdParamSchema,
  updateIssueSchema,
  listMyIssuesSchema,
} = require('../validators/issue.validator');

const router = express.Router();

router.use(authenticate);

router.get('/my', validate(listMyIssuesSchema), issueController.listMyIssues);

router
  .route('/:issueId')
  .get(validate(issueIdParamSchema), issueController.getIssue)
  .patch(validate(updateIssueSchema), issueController.updateIssue)
  .delete(validate(issueIdParamSchema), issueController.deleteIssue);

module.exports = router;
