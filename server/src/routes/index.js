const express = require('express');
const mongoose = require('mongoose');
const ApiResponse = require('../utils/ApiResponse');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const projectRoutes = require('./project.routes');
const issueRoutes = require('./issue.routes');
const dashboardRoutes = require('./dashboard.routes');
const searchRoutes = require('./search.routes');
const analyticsRoutes = require('./analytics.routes');
const activityRoutes = require('./activity.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return ApiResponse.send(res, 200, 'IssueSphere API is running', {
    status: 'ok',
    database: dbReady ? 'connected' : 'disconnected',
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/projects', projectRoutes);
router.use('/issues', issueRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/search', searchRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/activity', activityRoutes);

module.exports = router;
