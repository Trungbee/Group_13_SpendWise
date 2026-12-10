const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

// Profile routes are open to every logged-in account, users and admins alike
router.use(authMiddleware);

router.get('/me', userController.getProfile);

router.put('/me', userController.updateProfile);

router.put('/me/password', userController.changePassword);

module.exports = router;
