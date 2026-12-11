const express = require('express');
const { z } = require('zod');
const userController = require('../controllers/user.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');

const listUsersQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(100).optional(),
  }),
});

const router = express.Router();

router.use(authenticate);
router.get('/', validate(listUsersQuerySchema), userController.listUsers);

module.exports = router;
