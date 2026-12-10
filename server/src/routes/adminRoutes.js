const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Every admin route requires an active admin account
router.use(authMiddleware, requireRole('admin'));

router.get('/stats', adminController.getSystemStats);

// User management
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.setUserStatus);
router.patch('/users/:id/role', adminController.setUserRole);

// Category management
router.get('/categories', adminController.listCategories);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);
router.patch('/categories/:id/status', adminController.setCategoryStatus);
router.delete('/categories/:id', adminController.deleteCategory);

module.exports = router;
