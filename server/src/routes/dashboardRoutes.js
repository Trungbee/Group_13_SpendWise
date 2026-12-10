const express = require('express');
const router = express.Router();

const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Personal finance data is for regular users only; admins use /api/admin
router.use(authMiddleware, requireRole('user'));

router.get('/', dashboardController.getDashboard);

module.exports = router;