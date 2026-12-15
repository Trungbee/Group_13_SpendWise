const pool = require('../config/db');

// Get this month's income and expenses, and the all-time balance
// (all income minus all expenses dated up to today)
const getMonthlySummary = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT
            COALESCE(SUM(
                CASE WHEN type = 'income'
                    AND YEAR(transaction_date) = YEAR(CURDATE())
                    AND MONTH(transaction_date) = MONTH(CURDATE())
                THEN amount ELSE 0 END
            ), 0) AS totalIncome,

            COALESCE(SUM(
                CASE WHEN type = 'expense'
                    AND YEAR(transaction_date) = YEAR(CURDATE())
                    AND MONTH(transaction_date) = MONTH(CURDATE())
                THEN amount ELSE 0 END
            ), 0) AS totalExpenses,

            COALESCE(SUM(
                CASE
                    WHEN transaction_date > CURDATE() THEN 0
                    WHEN type = 'income' THEN amount
                    ELSE -amount
                END
            ), 0) AS currentBalance

         FROM transactions
         WHERE user_id = ?`,
        [userId]
    );

    const totalIncome = Number(rows[0].totalIncome);
    const totalExpenses = Number(rows[0].totalExpenses);

    return {
        totalIncome,
        totalExpenses,
        monthlyBalance: totalIncome - totalExpenses,
        currentBalance: Number(rows[0].currentBalance)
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
         ORDER BY month DESC`,
        [userId]
    );

    const totalsByMonth = new Map(
        rows.map((row) => [row.month, row])
    );

    // Return all six months, current month first, with 0 for months that have no transactions
    const today = new Date();
    const trend = [];

    for (let offset = 0; offset <= 5; offset += 1) {
        const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
        const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const row = totalsByMonth.get(month);

        trend.push({
            month,
            totalIncome: row ? Number(row.totalIncome) : 0,
            totalExpenses: row ? Number(row.totalExpenses) : 0
        });
    }

    return trend;
};

module.exports = {
    getMonthlySummary,
    getRecentTransactions,
    getMonthlyTrend
};