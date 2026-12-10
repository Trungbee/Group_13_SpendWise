
const pool = require('../config/db');

// Get all budgets belonging to a user
const findAllByUser = async (userId, month, year) => {
    let sql = `
        SELECT
            b.id,
            b.user_id,
            b.category_id,
            c.name AS category_name,
            b.amount,
            b.budget_month,
            b.budget_year,
            b.created_at,
            COALESCE(SUM(t.amount), 0) AS spent_amount
        FROM budgets b
        JOIN categories c ON b.category_id = c.id
        LEFT JOIN transactions t
            ON t.user_id = b.user_id
            AND t.category_id = b.category_id
            AND t.type = 'expense'
            AND MONTH(t.transaction_date) = b.budget_month
            AND YEAR(t.transaction_date) = b.budget_year
        WHERE b.user_id = ?
    `;

    const params = [userId];

    if (month) {
        sql += ' AND b.budget_month = ?';
        params.push(month);
    }

    if (year) {
        sql += ' AND b.budget_year = ?';
        params.push(year);
    }

    sql += `
        GROUP BY
            b.id,
            b.user_id,
            b.category_id,
            c.name,
            b.amount,
            b.budget_month,
            b.budget_year,
            b.created_at
        ORDER BY b.budget_year DESC, b.budget_month DESC, c.name ASC
    `;

    const [rows] = await pool.execute(sql, params);
    return rows;
};

// Find one budget belonging to a user
const findByIdAndUser = async (budgetId, userId) => {
    const [rows] = await pool.execute(
        `SELECT
            b.id,
            b.user_id,
            b.category_id,
            c.name AS category_name,
            b.amount,
            b.budget_month,
            b.budget_year,
            COALESCE(SUM(t.amount), 0) AS spent_amount
         FROM budgets b
         JOIN categories c ON b.category_id = c.id
         LEFT JOIN transactions t
            ON t.user_id = b.user_id
            AND t.category_id = b.category_id
            AND t.type = 'expense'
            AND MONTH(t.transaction_date) = b.budget_month
            AND YEAR(t.transaction_date) = b.budget_year
         WHERE b.id = ? AND b.user_id = ?
         GROUP BY
            b.id,
            b.user_id,
            b.category_id,
            c.name,
            b.amount,
            b.budget_month,
            b.budget_year`,
        [budgetId, userId]
    );

    return rows[0] || null;
};

// Check that the selected category is an expense category
const findExpenseCategoryById = async (categoryId) => {
    const [rows] = await pool.execute(
        `SELECT id, name, type, is_active
         FROM categories
         WHERE id = ? AND type = 'expense'`,
        [categoryId]
    );

    return rows[0] || null;
};

// Create a budget
const create = async (budget) => {
    const [result] = await pool.execute(
        `INSERT INTO budgets
            (user_id, category_id, amount, budget_month, budget_year)
         VALUES (?, ?, ?, ?, ?)`,
        [
            budget.userId,
            budget.categoryId,
            budget.amount,
            budget.month,
            budget.year
        ]
    );

    return result.insertId;
};

// Update a budget
const update = async (budgetId, userId, budget) => {
    const [result] = await pool.execute(
        `UPDATE budgets
         SET category_id = ?,
             amount = ?,
             budget_month = ?,
             budget_year = ?
         WHERE id = ? AND user_id = ?`,
        [
            budget.categoryId,
            budget.amount,
            budget.month,
            budget.year,
            budgetId,
            userId
        ]
    );

    return result.affectedRows > 0;
};

// Delete a budget
const remove = async (budgetId, userId) => {
    const [result] = await pool.execute(
        `DELETE FROM budgets
         WHERE id = ? AND user_id = ?`,
        [budgetId, userId]
    );

    return result.affectedRows > 0;
};

module.exports = {
    findAllByUser,
    findByIdAndUser,
    findExpenseCategoryById,
    create,
    update,
    remove
};
