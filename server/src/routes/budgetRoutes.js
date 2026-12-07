
const express = require('express');
const router = express.Router();

const budgetController = require('../controllers/budgetController');
const authMiddleware = require('../middleware/authMiddleware');

// All budget routes require authentication
router.use(authMiddleware);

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
