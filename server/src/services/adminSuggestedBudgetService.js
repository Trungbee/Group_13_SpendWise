const suggestedBudgetModel = require('../models/suggestedBudgetModel');
const budgetModel = require('../models/budgetModel');
const { buildTree } = require('./suggestedBudgetService');
const { notFound, conflict } = require('../utils/httpError');

const MAX_INCOME = 1e13;
const MAX_AMOUNT = 9999999999.99;
const MAX_ITEMS_PER_PLAN = 30;

const toId = (value, label) => {
    const id = Number(value);

    if (!Number.isInteger(id) || id <= 0) {
        throw new Error(`Invalid ${label}.`);
    }

    return id;
};

const toName = (value, label) => {
    const name = typeof value === 'string' ? value.trim() : '';

    if (name.length < 1 || name.length > 100) {
        throw new Error(`${label} is required and can be at most 100 characters.`);
    }

    return name;
};

const toActive = (value) => {
    if (value === undefined) return true;

    if (typeof value !== 'boolean') {
        throw new Error('is_active must be true or false.');
    }

    return value;
};

const toMoney = (value, label) => {
    const number = Number(value);

    if (value === '' || value === null || !Number.isFinite(number) || number < 0) {
        throw new Error(`${label} must be a number of zero or more.`);
    }

    if (number > MAX_INCOME) {
        throw new Error(`${label} is too large.`);
    }

    return Math.round(number * 100) / 100;
};

// ---------- Income ranges ----------

const validateRange = (body = {}) => {
    const name = toName(body.name, 'Range name');
    const min = toMoney(body.min_income === undefined ? 0 : body.min_income, 'Minimum income');

    const hasMax = body.max_income !== undefined &&
        body.max_income !== null &&
        body.max_income !== '';

    const max = hasMax ? toMoney(body.max_income, 'Maximum income') : null;

    if (max !== null && max <= min) {
        throw new Error('Maximum income must be greater than minimum income.');
    }

    return { name, min, max, isActive: toActive(body.is_active) };
};

// Ranges must not share any income: [min, max) is "min up to, not including, max"
const assertNoOverlap = async (range, excludeId = 0) => {
    const other = await suggestedBudgetModel.findOverlappingRange(
        range.min,
        range.max,
        excludeId
    );

    if (other) {
        throw conflict(`This range overlaps with "${other.name}". Adjust the minimum or maximum income.`);
    }
};

const duplicateNameError = (error, message) => {
    if (error.code === 'ER_DUP_ENTRY') {
        return conflict(message);
    }

    return error;
};

const listAll = () => buildTree(false);

const findRangeOrFail = async (id) => {
    const range = await suggestedBudgetModel.findRangeById(id);

    if (!range) {
        throw notFound('Income range not found.');
    }

    return range;
};

const getRange = async (id) => {
    const tree = await buildTree(false);

    return tree.find((range) => range.id === id);
};

const createRange = async (body) => {
    const range = validateRange(body);

    await assertNoOverlap(range);

    try {
        const id = await suggestedBudgetModel.insertRange(range);

        return await getRange(id);
    } catch (error) {
        throw duplicateNameError(error, 'An income range with this name already exists.');
    }
};

const updateRange = async (rawId, body) => {
    const id = toId(rawId, 'range ID');

    await findRangeOrFail(id);

    const range = validateRange(body);

    await assertNoOverlap(range, id);

    try {
        await suggestedBudgetModel.updateRange(id, range);

        return await getRange(id);
    } catch (error) {
        throw duplicateNameError(error, 'An income range with this name already exists.');
    }
};

const deleteRange = async (rawId) => {
    const id = toId(rawId, 'range ID');

    await findRangeOrFail(id);
    await suggestedBudgetModel.deleteRange(id);
};

// ---------- Plans ----------

// existingCategoryIds: categories the plan already has, which may stay
// even if an admin has deactivated them since
const validatePlan = async (body = {}, existingCategoryIds = new Set()) => {
    const name = toName(body.name, 'Plan name');

    let description = null;

    if (body.description !== undefined && body.description !== null) {
        if (typeof body.description !== 'string' || body.description.trim().length > 255) {
            throw new Error('Description can be at most 255 characters.');
        }

        description = body.description.trim() || null;
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
        throw new Error('Add at least one category to the plan.');
    }

    if (body.items.length > MAX_ITEMS_PER_PLAN) {
        throw new Error(`A plan can have at most ${MAX_ITEMS_PER_PLAN} categories.`);
    }

    const seen = new Set();
    const items = [];

    for (const raw of body.items) {
        const categoryId = toId(raw?.category_id, 'category ID');

        if (seen.has(categoryId)) {
            throw new Error('Each category can only appear once in a plan.');
        }

        seen.add(categoryId);

        if (!/^\d+(\.\d{1,2})?$/.test(String(raw.amount)) ||
            Number(raw.amount) <= 0 ||
            Number(raw.amount) > MAX_AMOUNT) {
            throw new Error('Each amount must be greater than zero, with at most two decimal places.');
        }

        const category = await budgetModel.findExpenseCategoryById(categoryId);

        if (!category) {
            throw new Error('Plans can only use expense categories.');
        }

        if (!category.is_active && !existingCategoryIds.has(categoryId)) {
            throw new Error(`The category "${category.name}" is inactive and cannot be added.`);
        }

        items.push({ categoryId, amount: Number(raw.amount) });
    }

    return { name, description, isActive: toActive(body.is_active), items };
};

const getPlan = async (id) => {
    const tree = await buildTree(false);

    for (const range of tree) {
        const plan = range.plans.find((p) => p.id === id);

        if (plan) return plan;
    }

    return undefined;
};

const createPlan = async (rawRangeId, body) => {
    const rangeId = toId(rawRangeId, 'range ID');

    await findRangeOrFail(rangeId);

    const plan = await validatePlan(body);

    try {
        const id = await suggestedBudgetModel.insertPlan({ rangeId, ...plan });

        return await getPlan(id);
    } catch (error) {
        throw duplicateNameError(error, 'This income range already has a plan with this name.');
    }
};

const updatePlan = async (rawId, body) => {
    const id = toId(rawId, 'plan ID');

    const existing = await suggestedBudgetModel.findPlanById(id);

    if (!existing) {
        throw notFound('Plan not found.');
    }

    const currentItems = await suggestedBudgetModel.findItemsByPlan(id);
    const plan = await validatePlan(
        body,
        new Set(currentItems.map((item) => item.category_id))
    );

    try {
        await suggestedBudgetModel.updatePlan(id, plan);

        return await getPlan(id);
    } catch (error) {
        throw duplicateNameError(error, 'This income range already has a plan with this name.');
    }
};

const deletePlan = async (rawId) => {
    const id = toId(rawId, 'plan ID');

    if (!(await suggestedBudgetModel.findPlanById(id))) {
        throw notFound('Plan not found.');
    }

    await suggestedBudgetModel.deletePlan(id);
};

module.exports = {
    listAll,
    createRange,
    updateRange,
    deleteRange,
    createPlan,
    updatePlan,
    deletePlan
};
