
const budgetService = require('../services/budgetService');

// Get all budgets
const getAllBudgets = async (req, res) => {
    try {
        const budgets = await budgetService.getAllBudgets(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            message: 'Budgets retrieved successfully.',
            data: budgets
        });
    } catch (error) {
        console.error('Get budgets error:', error);

        return res.status(400).json({
            message: error.message || 'Unable to retrieve budgets.'
        });
    }
};

// Get one budget
const getBudgetById = async (req, res) => {
    try {
        const budget = await budgetService.getBudgetById(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            message: 'Budget retrieved successfully.',
            data: budget
        });
    } catch (error) {
        console.error('Get budget error:', error);

        const status = error.message === 'Budget not found.' ? 404 : 400;

        return res.status(status).json({
            message: error.message || 'Unable to retrieve budget.'
        });
    }
};

// Create a budget
const createBudget = async (req, res) => {
    try {
        const budget = await budgetService.createBudget(
            req.user.id,
            req.body
        );

        return res.status(201).json({
            message: 'Budget created successfully.',
            data: budget
        });
    } catch (error) {
        console.error('Create budget error:', error);

        const status = error.message.includes('already exists') ? 409 : 400;

        return res.status(status).json({
            message: error.message || 'Unable to create budget.'
        });
    }
};

// Update a budget
const updateBudget = async (req, res) => {
    try {
        const budget = await budgetService.updateBudget(
            req.params.id,
            req.user.id,
            req.body
        );

        return res.status(200).json({
            message: 'Budget updated successfully.',
            data: budget
        });
    } catch (error) {
        console.error('Update budget error:', error);

        let status = 400;

        if (error.message === 'Budget not found.') {
            status = 404;
        } else if (error.message.includes('already exists')) {
            status = 409;
        }

        return res.status(status).json({
            message: error.message || 'Unable to update budget.'
        });
    }
};

// Delete a budget
const deleteBudget = async (req, res) => {
    try {
        const result = await budgetService.deleteBudget(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            message: result.message
        });
    } catch (error) {
        console.error('Delete budget error:', error);

        const status = error.message === 'Budget not found.' ? 404 : 400;

        return res.status(status).json({
            message: error.message || 'Unable to delete budget.'
        });
    }
};

module.exports = {
    getAllBudgets,
    getBudgetById,
    createBudget,
    updateBudget,
    deleteBudget
};
