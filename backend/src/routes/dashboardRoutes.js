const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// All dashboard routes can be aggregated here
router.get('/data', dashboardController.getDashboardData);

module.exports = router;
