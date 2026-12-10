const budgetModel = require('../models/budgetModel');
const { notFound, conflict } = require('../utils/httpError');

// Spending at or above this share of the budget is flagged as approaching the limit
const WARNING_THRESHOLD_PERCENT = 80;

// exceeded: spent more than the budget
// warning: spent at least WARNING_THRESHOLD_PERCENT of it
// within_limit: below that
const getBudgetStatus = (spentAmount, amount, usagePercentage) => {
    if (spentAmount > amount) {
        return 'exceeded';
    }

    if (usagePercentage >= WARNING_THRESHOLD_PERCENT) {
        return 'warning';
    }

    return 'within_limit';
};

const calculateBudgetProgress = (budget) => {
    const amount = Number(budget.amount);
    const spentAmount = Number(budget.spent_amount);

    const remainingAmount = amount - spentAmount;
    const usagePercentage = (spentAmount / amount) * 100;

    return {
        ...budget,
        amount,
        spent_amount: spentAmount,
        remaining_amount: Number(remainingAmount.toFixed(2)),
        usage_percentage: Number(usagePercentage.toFixed(2)),
        status: getBudgetStatus(spentAmount, amount, usagePercentage)
    };
};

// Validate positive integer IDs
const validateId = (id, fieldName) => {
    const value = Number(id);

    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(`Invalid ${fieldName}.`);
    }

    return value;
};

// Validate budget information
const validateBudget = (budget) => {
    const categoryId = validateId(
        budget.category_id,
        'category ID'
    );

    const amount = Number(budget.amount);
    const month = Number(budget.budget_month);
    const year = Number(budget.budget_year);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Budget amount must be greater than zero.');
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(budget.amount))) {
        throw new Error('Budget amount can have a maximum of two decimal places.');
    }

    if (!Number.isInteger(month) || month < 1 || month > 12) {
        throw new Error('Budget month must be between 1 and 12.');
    }

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
        throw new Error('Invalid budget year.');
    }

    return {
        categoryId,
        amount,
        month,
        year
    };
};

// Get all budgets for a user
const getAllBudgets = async (userId, filters = {}) => {
    userId = validateId(userId, 'user ID');

    const month = filters.month
        ? Number(filters.month)
        : null;

    const year = filters.year
        ? Number(filters.year)
        : null;

    if (month !== null &&
        (!Number.isInteger(month) || month < 1 || month > 12)) {
        throw new Error('Budget month must be between 1 and 12.');
    }

    if (year !== null &&
        (!Number.isInteger(year) || year < 2000 || year > 2100)) {
        throw new Error('Invalid budget year.');
    }

    const budgets = await budgetModel.findAllByUser(userId, month, year);

    return budgets.map(calculateBudgetProgress);
};

// Get one budget
const getBudgetById = async (budgetId, userId) => {
    budgetId = validateId(budgetId, 'budget ID');
    userId = validateId(userId, 'user ID');

    const budget = await budgetModel.findByIdAndUser(
        budgetId,
        userId
    );

    if (!budget) {
        throw notFound('Budget not found.');
    }

    return calculateBudgetProgress(budget);
};

// Check that the category is an active expense category.
// keptCategoryId: when editing, the budget's current category may stay
// even if an admin has since deactivated it.
const validateBudgetCategory = async (categoryId, keptCategoryId = null) => {
    const category = await budgetModel.findExpenseCategoryById(categoryId);

    if (!category) {
        throw new Error('Invalid category. Please select an expense category.');
    }

    if (!category.is_active && categoryId !== keptCategoryId) {
        throw new Error('This category is no longer available. Please choose another one.');
    }
};

// Create a budget
const createBudget = async (userId, budgetData) => {
    userId = validateId(userId, 'user ID');

    const budget = validateBudget(budgetData);

    await validateBudgetCategory(budget.categoryId);

    try {
        const budgetId = await budgetModel.create({
            userId,
            ...budget
        });

        return await budgetModel.findByIdAndUser(
            budgetId,
            userId
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw conflict(
                'A budget already exists for this category and month.'
            );
        }

        throw error;
    }
};

// Update a budget
const updateBudget = async (budgetId, userId, budgetData) => {
    budgetId = validateId(budgetId, 'budget ID');
    userId = validateId(userId, 'user ID');

    const existingBudget = await getBudgetById(budgetId, userId);

    const budget = validateBudget(budgetData);

    await validateBudgetCategory(
        budget.categoryId,
        existingBudget.category_id
    );

    try {
        await budgetModel.update(budgetId, userId, budget);

        return await budgetModel.findByIdAndUser(
            budgetId,
            userId
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw conflict(
                'A budget already exists for this category and month.'
            );
        }

        throw error;
    }
};

// Delete a budget
const deleteBudget = async (budgetId, userId) => {
    budgetId = validateId(budgetId, 'budget ID');
    userId = validateId(userId, 'user ID');

    const budget = await budgetModel.findByIdAndUser(
        budgetId,
        userId
    );

    if (!budget) {
        throw notFound('Budget not found.');
    }

    await budgetModel.remove(budgetId, userId);

    return {
        message: 'Budget deleted successfully.'
    };
};

module.exports = {
    getAllBudgets,
    getBudgetById,
    createBudget,
    updateBudget,
    deleteBudget
};
