const pool = require('../config/db');

// Count regular user accounts by status, plus those created this month
const getUserStats = async () => {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS totalUsers,
            COALESCE(SUM(status = 'active'), 0) AS activeUsers,
            COALESCE(SUM(status = 'disabled'), 0) AS disabledUsers,
            COALESCE(SUM(
                YEAR(created_at) = YEAR(CURDATE())
                AND MONTH(created_at) = MONTH(CURDATE())
            ), 0) AS newUsersThisMonth
         FROM users
         WHERE role = 'user'`
    );

    return {
        totalUsers: Number(rows[0].totalUsers),
        activeUsers: Number(rows[0].activeUsers),
        disabledUsers: Number(rows[0].disabledUsers),
        newUsersThisMonth: Number(rows[0].newUsersThisMonth)
    };
};

const countTransactions = async () => {
    const [rows] = await pool.execute(
        'SELECT COUNT(*) AS total FROM transactions'
    );

    return Number(rows[0].total);
};

const countCategories = async () => {
    const [rows] = await pool.execute(
        'SELECT COUNT(*) AS total FROM categories'
    );

    return Number(rows[0].total);
};

module.exports = {
    getUserStats,
    countTransactions,
    countCategories
};
