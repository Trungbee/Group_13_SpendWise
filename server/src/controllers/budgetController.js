const budgetService = require('../services/budgetService');
const { sendError } = require('../utils/httpError');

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
        return sendError(res, error, 'Get budgets');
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
        return sendError(res, error, 'Get budget');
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
        return sendError(res, error, 'Create budget');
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
        return sendError(res, error, 'Update budget');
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
        return sendError(res, error, 'Delete budget');
    }
};

module.exports = {
    getAllBudgets,
    getBudgetById,
    createBudget,
    updateBudget,
    deleteBudget
};
