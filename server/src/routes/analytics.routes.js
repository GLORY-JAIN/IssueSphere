const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  analyticsOverviewQuerySchema,
  projectHealthParamSchema,
} = require('../validators/analytics.validator');

const router = express.Router();

router.use(authenticate);

router.get('/overview', validate(analyticsOverviewQuerySchema), analyticsController.getOverview);
router.get(
  '/projects/:projectId/health',
  validate(projectHealthParamSchema),
  analyticsController.getProjectHealth
);

module.exports = router;
