const reportModel = require('../models/reportModel');
const { isValidDate, toDateString, listMonths, listDays } = require('../utils/dates');

// Longest period one report may cover, so the monthly chart stays readable
const MAX_MONTHS = 24;

const WEEKDAYS = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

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
        colorIndex: category.colorIndex,
        percentage: typeTotal > 0 ? round2((category.total / typeTotal) * 100) : 0
    }));
};

// One entry per day with running totals. Stops at today, or at the last
// transaction if later, so the rest of the current month is not drawn flat.
const buildDaily = (range, dailyTotals) => {
    const lastDate = dailyTotals.length > 0
        ? dailyTotals[dailyTotals.length - 1].date
        : '';
    const today = toDateString(new Date());
    const latest = lastDate > today ? lastDate : today;
    const endDate = latest < range.endDate ? latest : range.endDate;

    const byDate = new Map(dailyTotals.map((row) => [row.date, row]));
    let cumulativeIncome = 0;
    let cumulativeExpenses = 0;

    return listDays(range.startDate, endDate).map((date) => {
        const row = byDate.get(date);
        const totalIncome = row ? row.totalIncome : 0;
        const totalExpenses = row ? row.totalExpenses : 0;

        cumulativeIncome = round2(cumulativeIncome + totalIncome);
        cumulativeExpenses = round2(cumulativeExpenses + totalExpenses);

        return {
            date,
            totalIncome,
            totalExpenses,
            cumulativeIncome,
            cumulativeExpenses
        };
    });
};

// Expenses per day of the week, averaged over how often that weekday occurs
// in `daily` (days without spending count as 0)
const buildWeekdays = (daily) => {
    const totals = WEEKDAYS.map((weekday) => ({ weekday, total: 0, days: 0 }));

    for (const row of daily) {
        // getUTCDay() starts on Sunday; shift so Monday is 0
        const index = (new Date(`${row.date}T00:00:00.000Z`).getUTCDay() + 6) % 7;
        totals[index].total += row.totalExpenses;
        totals[index].days += 1;
    }

    return totals.map(({ weekday, total, days }) => ({
        weekday,
        totalExpenses: round2(total),
        averageExpenses: days > 0 ? round2(total / days) : 0
    }));
};

// Everything the Reports page shows, for one period
const getReport = async (userId, query) => {
    const range = resolveRange(query);

    const [totals, categoryTotals, monthlyTotals, dailyTotals] = await Promise.all([
        reportModel.getTotals(userId, range.startDate, range.endDate),
        reportModel.getCategoryTotals(userId, range.startDate, range.endDate),
        reportModel.getMonthlyTotals(userId, range.startDate, range.endDate),
        reportModel.getDailyTotals(userId, range.startDate, range.endDate)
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

    const daily = buildDaily(range, dailyTotals);

    return {
        range,
        summary,
        monthly,
        daily,
        weekdays: buildWeekdays(daily),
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
