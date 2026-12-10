
const express = require('express');
const router = express.Router();

const budgetController = require('../controllers/budgetController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Personal finance data is for regular users only; admins use /api/admin
router.use(authMiddleware, requireRole('user'));

// GET /api/budgets
router.get('/', budgetController.getAllBudgets);

// GET /api/budgets/:id
router.get('/:id', budgetController.getBudgetById);

// POST /api/budgets
router.post('/', budgetController.createBudget);

// PUT /api/budgets/:id
router.put('/:id', budgetController.updateBudget);

// DELETE /api/budgets/:id
router.delete('/:id', budgetController.deleteBudget);

module.exports = router;
