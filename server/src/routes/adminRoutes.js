const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const suggestedBudgets = require('../controllers/adminSuggestedBudgetController');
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

// Suggested budget management (income ranges and their plans)
router.get('/suggested-budgets', suggestedBudgets.list);
router.post('/suggested-budgets/ranges', suggestedBudgets.createRange);
router.put('/suggested-budgets/ranges/:id', suggestedBudgets.updateRange);
router.delete('/suggested-budgets/ranges/:id', suggestedBudgets.deleteRange);
router.post('/suggested-budgets/ranges/:rangeId/plans', suggestedBudgets.createPlan);
router.put('/suggested-budgets/plans/:id', suggestedBudgets.updatePlan);
router.delete('/suggested-budgets/plans/:id', suggestedBudgets.deletePlan);

module.exports = router;
