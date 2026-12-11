const express = require('express');
const searchController = require('../controllers/search.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { globalSearchSchema } = require('../validators/search.validator');

const router = express.Router();

router.use(authenticate);
router.get('/', validate(globalSearchSchema), searchController.searchWorkspace);

module.exports = router;
