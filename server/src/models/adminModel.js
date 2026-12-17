const pool = require('../config/db');

// ---------- System statistics ----------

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

const countAdmins = async () => {
    const [rows] = await pool.execute(
        "SELECT COUNT(*) AS total FROM users WHERE role = 'admin'"
    );

    return Number(rows[0].total);
};

const getTransactionStats = async () => {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS totalTransactions,
            COALESCE(SUM(
                YEAR(transaction_date) = YEAR(CURDATE())
                AND MONTH(transaction_date) = MONTH(CURDATE())
            ), 0) AS transactionsThisMonth
         FROM transactions`
    );

    return {
        totalTransactions: Number(rows[0].totalTransactions),
        transactionsThisMonth: Number(rows[0].transactionsThisMonth)
    };
};

const getCategoryStats = async () => {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS totalCategories,
            COALESCE(SUM(is_active = 0), 0) AS inactiveCategories
         FROM categories`
    );

    return {
        totalCategories: Number(rows[0].totalCategories),
        inactiveCategories: Number(rows[0].inactiveCategories)
    };
};

// Newest accounts, for the admin dashboard
const findRecentUsers = async (limit = 5) => {
    const [rows] = await pool.query(
        `SELECT id, username, email, role, status, created_at
         FROM users
         ORDER BY created_at DESC, id DESC
         LIMIT ?`,
        [limit]
    );

    return rows;
};

// ---------- User management ----------

// Build the shared WHERE clause for listing and counting users
const buildUserFilter = ({ search, status, role }) => {
    const conditions = [];
    const params = [];

    if (search) {
        conditions.push('(u.username LIKE ? OR u.email LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
    }

    if (status) {
        conditions.push('u.status = ?');
        params.push(status);
    }

    if (role) {
        conditions.push('u.role = ?');
        params.push(role);
    }

    return {
        where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
        params
    };
};

const findUsers = async (filters) => {
    const { where, params } = buildUserFilter(filters);

    // Uses pool.query (text protocol), not pool.execute, so bound LIMIT/OFFSET
    // placeholders happen to work here even on TiDB. Kept as literals anyway
    // for consistency with transactionModel.js and to avoid relying on that.
    const safeLimit = Number.isInteger(filters.limit) ? filters.limit : 20;
    const safeOffset = Number.isInteger(filters.offset) ? filters.offset : 0;

    const [rows] = await pool.query(
        `SELECT
            u.id,
            u.username,
            u.email,
            u.role,
            u.status,
            u.created_at,
            (SELECT COUNT(*) FROM transactions t WHERE t.user_id = u.id)
                AS transaction_count
         FROM users u
         ${where}
         ORDER BY u.created_at DESC, u.id DESC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        params
    );

    return rows.map((row) => ({
        ...row,
        transaction_count: Number(row.transaction_count)
    }));
};

const countUsers = async (filters) => {
    const { where, params } = buildUserFilter(filters);

    const [rows] = await pool.query(
        `SELECT COUNT(*) AS total FROM users u ${where}`,
        params
    );

    return Number(rows[0].total);
};

const findUserById = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT id, username, email, role, status, created_at
         FROM users
         WHERE id = ?`,
        [userId]
    );

    return rows[0] || null;
};

// Active admins other than the given account
const countOtherActiveAdmins = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM users
         WHERE role = 'admin' AND status = 'active' AND id <> ?`,
        [userId]
    );

    return Number(rows[0].total);
};

const updateUserStatus = async (userId, status) => {
    await pool.execute(
        'UPDATE users SET status = ? WHERE id = ?',
        [status, userId]
    );
};

const updateUserRole = async (userId, role) => {
    await pool.execute(
        'UPDATE users SET role = ? WHERE id = ?',
        [role, userId]
    );
};

module.exports = {
    getUserStats,
    countAdmins,
    getTransactionStats,
    getCategoryStats,
    findRecentUsers,
    findUsers,
    countUsers,
    findUserById,
    countOtherActiveAdmins,
    updateUserStatus,
    updateUserRole
};
