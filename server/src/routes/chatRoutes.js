const express = require('express');
const router = express.Router();

const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// The assistant reads personal finance data, so it is for regular users only
router.use(authMiddleware, requireRole('user'));

router.post('/', chatController.sendMessage);

module.exports = router;
