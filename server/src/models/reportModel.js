const pool = require('../config/db');

// Every query covers one user's transactions dated within [startDate, endDate]

// Income and expense totals and counts
const getTotals = async (userId, startDate, endDate) => {
    const [rows] = await pool.execute(
        `SELECT
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS totalIncome,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS totalExpenses,
            COALESCE(SUM(type = 'income'), 0) AS incomeCount,
            COALESCE(SUM(type = 'expense'), 0) AS expenseCount
         FROM transactions
         WHERE user_id = ?
         AND transaction_date BETWEEN ? AND ?`,
        [userId, startDate, endDate]
    );

    return {
        totalIncome: Number(rows[0].totalIncome),
        totalExpenses: Number(rows[0].totalExpenses),
        incomeCount: Number(rows[0].incomeCount),
        expenseCount: Number(rows[0].expenseCount)
    };
};

// Totals per category, largest first within each type
const getCategoryTotals = async (userId, startDate, endDate) => {
    const [rows] = await pool.execute(
        `SELECT
            c.id AS categoryId,
            c.name AS categoryName,
            t.type,
            SUM(t.amount) AS total,
            COUNT(*) AS transactionCount,
            -- Position among all categories of its type, so a category
            -- keeps the same chart color in every period
            (SELECT COUNT(*) FROM categories o
             WHERE o.type = c.type AND o.id < c.id) AS colorIndex
         FROM transactions t
         JOIN categories c ON t.category_id = c.id
         WHERE t.user_id = ?
         AND t.transaction_date BETWEEN ? AND ?
         GROUP BY c.id, c.name, t.type
         ORDER BY t.type ASC, total DESC, c.name ASC`,
        [userId, startDate, endDate]
    );

    return rows.map((row) => ({
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        type: row.type,
        total: Number(row.total),
        transactionCount: Number(row.transactionCount),
        colorIndex: Number(row.colorIndex)
    }));
};

// Income and expense totals per month (YYYY-MM); months without data are absent
const getMonthlyTotals = async (userId, startDate, endDate) => {
    const [rows] = await pool.execute(
        `SELECT
            DATE_FORMAT(transaction_date, '%Y-%m') AS month,
            SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS totalIncome,
            SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS totalExpenses
         FROM transactions
         WHERE user_id = ?
         AND transaction_date BETWEEN ? AND ?
         GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
         ORDER BY month ASC`,
        [userId, startDate, endDate]
    );

    return rows.map((row) => ({
        month: row.month,
        totalIncome: Number(row.totalIncome),
        totalExpenses: Number(row.totalExpenses)
    }));
};

// Income and expense totals per day (YYYY-MM-DD); days without data are absent
const getDailyTotals = async (userId, startDate, endDate) => {
    const [rows] = await pool.execute(
        `SELECT
            DATE_FORMAT(transaction_date, '%Y-%m-%d') AS date,
            SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS totalIncome,
            SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS totalExpenses
         FROM transactions
         WHERE user_id = ?
         AND transaction_date BETWEEN ? AND ?
         GROUP BY DATE_FORMAT(transaction_date, '%Y-%m-%d')
         ORDER BY date ASC`,
        [userId, startDate, endDate]
    );

    return rows.map((row) => ({
        date: row.date,
        totalIncome: Number(row.totalIncome),
        totalExpenses: Number(row.totalExpenses)
    }));
};

module.exports = {
    getTotals,
    getCategoryTotals,
    getMonthlyTotals,
    getDailyTotals
};
