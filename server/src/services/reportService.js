const reportModel = require('../models/reportModel');
const { isValidDate, toDateString, listMonths } = require('../utils/dates');

// Longest period one report may cover, so the monthly chart stays readable
const MAX_MONTHS = 24;

const round2 = (value) => Math.round(value * 100) / 100;

// Read startDate/endDate from the query; default to the current month
const resolveRange = (query = {}) => {
    const { startDate, endDate } = query;

    if (!startDate && !endDate) {
        const today = new Date();

        return {
            startDate: toDateString(new Date(today.getFullYear(), today.getMonth(), 1)),
            endDate: toDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0))
        };
    }

    if (!startDate || !endDate) {
        throw new Error('Provide both a start date and an end date.');
    }

    if (!isValidDate(startDate) || !isValidDate(endDate)) {
        throw new Error('Dates must use a valid YYYY-MM-DD format.');
    }

    if (startDate > endDate) {
        throw new Error('Start date cannot be later than end date.');
    }

    if (listMonths(startDate, endDate).length > MAX_MONTHS) {
        throw new Error(`A report can cover at most ${MAX_MONTHS} months.`);
    }

    return { startDate, endDate };
};

// Add each category's share of its type's total
const withShares = (categories, typeTotal) => {
    return categories.map((category) => ({
        categoryId: category.categoryId,
        categoryName: category.categoryName,
        total: category.total,
        transactionCount: category.transactionCount,
        percentage: typeTotal > 0 ? round2((category.total / typeTotal) * 100) : 0
    }));
};

// Everything the Reports page shows, for one period
const getReport = async (userId, query) => {
    const range = resolveRange(query);

    const [totals, categoryTotals, monthlyTotals] = await Promise.all([
        reportModel.getTotals(userId, range.startDate, range.endDate),
        reportModel.getCategoryTotals(userId, range.startDate, range.endDate),
        reportModel.getMonthlyTotals(userId, range.startDate, range.endDate)
    ]);

    const net = round2(totals.totalIncome - totals.totalExpenses);

    const summary = {
        totalIncome: totals.totalIncome,
        totalExpenses: totals.totalExpenses,
        net,
        // Share of income left after expenses; undefined without income
        savingsRate: totals.totalIncome > 0
            ? round2((net / totals.totalIncome) * 100)
            : null,
        incomeCount: totals.incomeCount,
        expenseCount: totals.expenseCount,
        transactionCount: totals.incomeCount + totals.expenseCount
    };

    // One entry per month in the period, with 0 for months without data
    const byMonth = new Map(monthlyTotals.map((row) => [row.month, row]));

    const monthly = listMonths(range.startDate, range.endDate).map((month) => {
        const row = byMonth.get(month);
        const totalIncome = row ? row.totalIncome : 0;
        const totalExpenses = row ? row.totalExpenses : 0;

        return {
            month,
            totalIncome,
            totalExpenses,
            net: round2(totalIncome - totalExpenses)
        };
    });

    return {
        range,
        summary,
        monthly,
        categories: {
            expense: withShares(
                categoryTotals.filter((c) => c.type === 'expense'),
                totals.totalExpenses
            ),
            income: withShares(
                categoryTotals.filter((c) => c.type === 'income'),
                totals.totalIncome
            )
        }
    };
};

module.exports = {
    getReport
};
