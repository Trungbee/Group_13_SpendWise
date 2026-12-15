const express = require('express');
const router = express.Router();

const suggestedBudgetController = require('../controllers/suggestedBudgetController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Importing writes to the user's own budgets, so this is for regular users only
router.use(authMiddleware, requireRole('user'));

// GET /api/suggested-budgets
router.get('/', suggestedBudgetController.list);

// POST /api/suggested-budgets/plans/:id/import
router.post('/plans/:id/import', suggestedBudgetController.importPlan);

module.exports = router;
