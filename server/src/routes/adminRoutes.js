const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Every admin route requires an active admin account
router.use(authMiddleware, requireRole('admin'));

router.get('/stats', adminController.getSystemStats);

module.exports = router;
