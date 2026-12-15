const service = require('../services/adminSuggestedBudgetService');
const { sendError } = require('../utils/httpError');

// Run a handler and send its { status, message, data } result
const handle = (context, run) => async (req, res) => {
    try {
        const { status = 200, message, data } = await run(req);
        const body = data === undefined ? { message } : { message, data };

        return res.status(status).json(body);
    } catch (error) {
        return sendError(res, error, context);
    }
};

// GET /api/admin/suggested-budgets
const list = handle('Admin suggested budgets', async () => ({
    message: 'Suggested budgets retrieved successfully.',
    data: await service.listAll()
}));

// POST /api/admin/suggested-budgets/ranges  { name, min_income, max_income, is_active }
const createRange = handle('Admin create range', async (req) => ({
    status: 201,
    message: 'Income range created successfully.',
    data: await service.createRange(req.body)
}));

// PUT /api/admin/suggested-budgets/ranges/:id
const updateRange = handle('Admin update range', async (req) => ({
    message: 'Income range updated successfully.',
    data: await service.updateRange(req.params.id, req.body)
}));

// DELETE /api/admin/suggested-budgets/ranges/:id
const deleteRange = handle('Admin delete range', async (req) => {
    await service.deleteRange(req.params.id);

    return { message: 'Income range deleted successfully.' };
});

// POST /api/admin/suggested-budgets/ranges/:rangeId/plans
//   { name, description, is_active, items: [{ category_id, amount }] }
const createPlan = handle('Admin create plan', async (req) => ({
    status: 201,
    message: 'Plan created successfully.',
    data: await service.createPlan(req.params.rangeId, req.body)
}));

// PUT /api/admin/suggested-budgets/plans/:id  (same body; items replace the old ones)
const updatePlan = handle('Admin update plan', async (req) => ({
    message: 'Plan updated successfully.',
    data: await service.updatePlan(req.params.id, req.body)
}));

// DELETE /api/admin/suggested-budgets/plans/:id
const deletePlan = handle('Admin delete plan', async (req) => {
    await service.deletePlan(req.params.id);

    return { message: 'Plan deleted successfully.' };
});

module.exports = {
    list,
    createRange,
    updateRange,
    deleteRange,
    createPlan,
    updatePlan,
    deletePlan
};
