const express = require('express');
const mongoose = require('mongoose');
const ApiResponse = require('../utils/ApiResponse');
const authRoutes = require('./auth.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return ApiResponse.send(res, 200, 'IssueSphere API is running', {
    status: 'ok',
    database: dbReady ? 'connected' : 'disconnected',
  });
});

router.use('/auth', authRoutes);

module.exports = router;
