const suggestedBudgetService = require('../services/suggestedBudgetService');
const { sendError } = require('../utils/httpError');

// GET /api/suggested-budgets
const list = async (req, res) => {
    try {
        return res.status(200).json({
            message: 'Suggested budgets retrieved successfully.',
            data: await suggestedBudgetService.listForUsers()
        });
    } catch (error) {
        return sendError(res, error, 'Get suggested budgets');
    }
};

// POST /api/suggested-budgets/plans/:id/import  { month, year, mode }
const importPlan = async (req, res) => {
    try {
        const result = await suggestedBudgetService.importPlan(
            req.user.id,
            req.params.id,
            req.body
        );

        return res.status(201).json({
            message: 'Suggested plan imported into your budgets.',
            data: result
        });
    } catch (error) {
        return sendError(res, error, 'Import suggested plan');
    }
};

module.exports = { list, importPlan };
