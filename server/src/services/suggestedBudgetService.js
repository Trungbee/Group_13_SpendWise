const suggestedBudgetModel = require('../models/suggestedBudgetModel');
const { notFound } = require('../utils/httpError');

const IMPORT_MODES = ['skip', 'overwrite'];

const sumAmounts = (items) =>
    Math.round(items.reduce((total, item) => total + item.amount, 0) * 100) / 100;

// Ranges -> plans -> items, built from three small queries.
// forUsers=true hides everything inactive, so users only see finished,
// usable plans; admins (forUsers=false) see all of it.
const buildTree = async (forUsers) => {
    const [ranges, plans, items] = await Promise.all([
        suggestedBudgetModel.findAllRanges(),
        suggestedBudgetModel.findAllPlans(),
        suggestedBudgetModel.findAllItems()
    ]);

    const itemsByPlan = new Map();

    for (const item of items) {
        if (forUsers && !item.category_is_active) continue;

        if (!itemsByPlan.has(item.plan_id)) {
            itemsByPlan.set(item.plan_id, []);
        }

        itemsByPlan.get(item.plan_id).push(item);
    }

    const plansByRange = new Map();

    for (const plan of plans) {
        if (forUsers && !plan.is_active) continue;

        const planItems = itemsByPlan.get(plan.id) || [];

        // A plan with nothing to import is not worth showing to users
        if (forUsers && planItems.length === 0) continue;

        if (!plansByRange.has(plan.range_id)) {
            plansByRange.set(plan.range_id, []);
        }

        plansByRange.get(plan.range_id).push({
            ...plan,
            items: planItems.map(({ plan_id, ...rest }) => rest),
            total_amount: sumAmounts(planItems)
        });
    }

    return ranges
        .filter((range) => !forUsers || range.is_active)
        .map((range) => ({ ...range, plans: plansByRange.get(range.id) || [] }))
        .filter((range) => !forUsers || range.plans.length > 0);
};

// What a regular user sees on the Suggested Budgets page
const listForUsers = () => buildTree(true);

const validateImport = (body = {}) => {
    const month = Number(body.month);
    const year = Number(body.year);
    const mode = body.mode === undefined ? 'skip' : body.mode;

    if (!Number.isInteger(month) || month < 1 || month > 12) {
        throw new Error('Budget month must be between 1 and 12.');
    }

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
        throw new Error('Invalid budget year.');
    }

    if (!IMPORT_MODES.includes(mode)) {
        throw new Error('Import mode must be "skip" or "overwrite".');
    }

    return { month, year, overwrite: mode === 'overwrite' };
};

// Copy a plan's amounts into the user's budgets for one month
const importPlan = async (userId, planId, body) => {
    planId = Number(planId);

    if (!Number.isInteger(planId) || planId <= 0) {
        throw new Error('Invalid plan ID.');
    }

    const { month, year, overwrite } = validateImport(body);

    const plan = await suggestedBudgetModel.findPlanById(planId);
    const range = plan ? await suggestedBudgetModel.findRangeById(plan.range_id) : null;

    if (!plan || !plan.is_active || !range || !range.is_active) {
        throw notFound('Suggested plan not found.');
    }

    // Categories an admin has deactivated since are left out
    const items = (await suggestedBudgetModel.findItemsByPlan(planId))
        .filter((item) => item.category_is_active);

    if (items.length === 0) {
        throw new Error('This plan has no categories that can be imported right now.');
    }

    const result = await suggestedBudgetModel.applyToBudgets(
        userId,
        month,
        year,
        items,
        overwrite
    );

    return { ...result, month, year, plan_name: plan.name };
};

module.exports = {
    buildTree,
    listForUsers,
    importPlan
};
