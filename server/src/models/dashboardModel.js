const pool = require('../config/db');

// Get income, expenses and balance for the current month
const getMonthlySummary = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT
            COALESCE(
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END),
                0
            ) AS totalIncome,

            COALESCE(
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END),
                0
            ) AS totalExpenses

         FROM transactions
         WHERE user_id = ?
         AND YEAR(transaction_date) = YEAR(CURDATE())
         AND MONTH(transaction_date) = MONTH(CURDATE())`,
        [userId]
    );

    const totalIncome = Number(rows[0].totalIncome);
    const totalExpenses = Number(rows[0].totalExpenses);

    return {
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses
    };
};

// Get the five most recent transactions
const getRecentTransactions = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT
            t.id,
            t.category_id,
            c.name AS category_name,
            t.type,
            t.amount,
            t.description,
            t.transaction_date

         FROM transactions t
         JOIN categories c ON t.category_id = c.id
         WHERE t.user_id = ?
         ORDER BY t.transaction_date DESC, t.id DESC
         LIMIT 5`,
        [userId]
    );

    return rows;
};

// Get monthly income and expenses for the last six months
const getMonthlyTrend = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT
            DATE_FORMAT(transaction_date, '%Y-%m') AS month,
            SUM(
                CASE WHEN type = 'income' THEN amount ELSE 0 END
            ) AS totalIncome,
            SUM(
                CASE WHEN type = 'expense' THEN amount ELSE 0 END
            ) AS totalExpenses

         FROM transactions
         WHERE user_id = ?
         AND transaction_date >=
             DATE_FORMAT(
                 DATE_SUB(CURDATE(), INTERVAL 5 MONTH),
                 '%Y-%m-01'
             )
         AND transaction_date <= CURDATE()
         GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
         ORDER BY month ASC`,
        [userId]
    );

    return rows.map((row) => ({
        month: row.month,
        totalIncome: Number(row.totalIncome),
        totalExpenses: Number(row.totalExpenses)
    }));
};

module.exports = {
    getMonthlySummary,
    getRecentTransactions,
    getMonthlyTrend
};