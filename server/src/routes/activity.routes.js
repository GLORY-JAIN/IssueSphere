const express = require('express');
const activityController = require('../controllers/activity.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { activityListQuerySchema } = require('../validators/analytics.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate(activityListQuerySchema), activityController.listRecentActivity);

module.exports = router;
