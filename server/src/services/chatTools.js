const reportService = require('./reportService');
const budgetService = require('./budgetService');
const dashboardService = require('./dashboardService');
const transactionService = require('./transactionService');
const { cleanDraft } = require('./smsScanService');

// The functions the AI may call. Rules:
// - They only read data, always for the logged-in user. The user ID comes from
//   the session; it is not a parameter the AI can set.
// - draft_transaction saves nothing. The user reviews the draft in the chat and
//   saves it through the normal POST /api/transactions.
//
// Each tool adds the figures it read to context.sources, so the chat can show
// the real numbers next to the AI's wording.

const MAX_LISTED_TRANSACTIONS = 20;
const MAX_DRAFTS = 5;

const DATE = { type: 'STRING', description: 'YYYY-MM-DD' };
const TYPE = { type: 'STRING', enum: ['income', 'expense'] };

const DECLARATIONS = [
    {
        name: 'get_report',
        description:
            'Total income, expenses, net and per-category and per-month totals for a period ' +
            'of at most 24 months. Use this for any "how much" question.',
        parameters: {
            type: 'OBJECT',
            properties: { start_date: DATE, end_date: DATE },
            required: ['start_date', 'end_date']
        }
    },
    {
        name: 'get_balance',
        description: 'Current balance: all income minus all expenses up to today.'
    },
    {
        name: 'get_budgets',
        description:
            'The budgets of one month, with the amount, spent, remaining and status ' +
            '(within_limit, warning or exceeded) of each category.',
        parameters: {
            type: 'OBJECT',
            properties: {
                month: { type: 'INTEGER', description: '1 to 12' },
                year: { type: 'INTEGER' }
            },
            required: ['month', 'year']
        }
    },
    {
        name: 'list_transactions',
        description:
            `Individual transactions, at most ${MAX_LISTED_TRANSACTIONS}. Use it to find or show ` +
            'specific ones (latest, largest, matching a word). Never add them up: use get_report for totals.',
        parameters: {
            type: 'OBJECT',
            properties: {
                type: TYPE,
                category_id: { type: 'INTEGER' },
                start_date: DATE,
                end_date: DATE,
                search: { type: 'STRING', description: 'Text in the description or category name' },
                sort_by: { type: 'STRING', enum: ['date', 'amount'] },
                sort_order: { type: 'STRING', enum: ['asc', 'desc'] },
                limit: { type: 'INTEGER' }
            }
        }
    },
    {
        name: 'draft_transaction',
        description:
            'Prepare one new transaction for the user to review. It is NOT saved until the user ' +
            'presses Save. Call it once per transaction the user wants to record.',
        parameters: {
            type: 'OBJECT',
            properties: {
                type: TYPE,
                amount: { type: 'NUMBER', description: 'In VND, e.g. "50k" is 50000, "2tr" is 2000000' },
                date: DATE,
                category_id: {
                    type: 'INTEGER',
                    description: 'Best matching category of the same type. Leave out if none fits.'
                },
                description: { type: 'STRING', description: 'Short label, e.g. "Phở"' }
            },
            required: ['type', 'amount', 'date', 'description']
        }
    }
];

const getReport = async (args, { userId, sources }) => {
    // Without both dates the service would quietly use the current month
    if (!args.start_date || !args.end_date) {
        throw new Error('Provide both a start date and an end date.');
    }

    const { range, summary, monthly, categories } = await reportService.getReport(userId, {
        startDate: args.start_date,
        endDate: args.end_date
    });

    sources.push({
        kind: 'report',
        startDate: range.startDate,
        endDate: range.endDate,
        rows: [
            { label: 'Total income', amount: summary.totalIncome },
            { label: 'Total expenses', amount: summary.totalExpenses },
            ...categories.expense.map((c) => ({ label: c.categoryName, amount: c.total }))
        ]
    });

    const toCategory = (c) => ({
        name: c.categoryName,
        total: c.total,
        percentage: c.percentage,
        transaction_count: c.transactionCount
    });

    return {
        range,
        summary,
        monthly,
        expense_categories: categories.expense.map(toCategory),
        income_categories: categories.income.map(toCategory)
    };
};

const getBalance = async (args, { userId, sources }) => {
    const { summary } = await dashboardService.getDashboardData(userId);

    sources.push({
        kind: 'balance',
        rows: [{ label: 'Current balance', amount: summary.currentBalance }]
    });

    return { current_balance: summary.currentBalance };
};

const getBudgets = async (args, { userId, sources }) => {
    if (!args.month || !args.year) {
        throw new Error('Provide both a month and a year.');
    }

    const budgets = await budgetService.getAllBudgets(userId, {
        month: args.month,
        year: args.year
    });

    sources.push({
        kind: 'budgets',
        month: Number(args.month),
        year: Number(args.year),
        rows: budgets.map((b) => ({
            label: b.category_name,
            amount: b.spent_amount,
            limit: b.amount
        }))
    });

    return {
        budgets: budgets.map((b) => ({
            category: b.category_name,
            budget: b.amount,
            spent: b.spent_amount,
            remaining: b.remaining_amount,
            usage_percentage: b.usage_percentage,
            status: b.status
        }))
    };
};

const listTransactions = async (args, { userId, sources }) => {
    const requested = Number(args.limit);
    const limit = Number.isInteger(requested) && requested > 0
        ? Math.min(requested, MAX_LISTED_TRANSACTIONS)
        : 10;

    // One extra row tells whether there are more
    const rows = await transactionService.getAllTransactions(userId, {
        type: args.type,
        categoryId: args.category_id,
        startDate: args.start_date,
        endDate: args.end_date,
        search: args.search,
        sortBy: args.sort_by,
        sortOrder: args.sort_order,
        limit: limit + 1
    });

    const transactions = rows.slice(0, limit).map((t) => ({
        date: t.transaction_date,
        type: t.type,
        category: t.category_name,
        description: t.description,
        amount: Number(t.amount)
    }));

    sources.push({
        kind: 'transactions',
        rows: transactions.map((t) => ({
            label: t.description || t.category,
            date: t.date,
            type: t.type,
            amount: t.amount
        }))
    });

    return { transactions, has_more: rows.length > limit };
};

const draftTransaction = async (args, { drafts, categories, today }) => {
    if (drafts.length >= MAX_DRAFTS) {
        throw new Error(`At most ${MAX_DRAFTS} transactions can be drafted per message.`);
    }

    // Same checks as a scanned SMS: a doubtful date or category becomes null
    // and the user fills it in
    const draft = cleanDraft(
        args,
        categories.filter((c) => c.is_active),
        today
    );

    if (!draft) {
        throw new Error('The type must be income or expense and the amount greater than zero.');
    }

    delete draft.time;
    drafts.push(draft);

    return {
        status: 'waiting_for_user_to_save',
        draft,
        missing: ['date', 'category_id'].filter((field) => draft[field] === null)
    };
};

const HANDLERS = {
    get_report: getReport,
    get_balance: getBalance,
    get_budgets: getBudgets,
    list_transactions: listTransactions,
    draft_transaction: draftTransaction
};

// Run one function call from the AI. Validation errors are returned to the AI
// so it can correct itself; database errors are real failures and are thrown.
const runTool = async (name, args, context) => {
    if (!Object.hasOwn(HANDLERS, name)) {
        return { error: 'Unknown function.' };
    }

    try {
        return await HANDLERS[name](args || {}, context);
    } catch (error) {
        if (error.code) {
            throw error;
        }

        return { error: error.message };
    }
};

module.exports = {
    DECLARATIONS,
    runTool
};
