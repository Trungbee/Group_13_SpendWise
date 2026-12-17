
const pool = require('../config/db');

// Get all transactions belonging to a specific user
const findAllByUser = async (userId, filters = {}) => {
    let sql = `
        SELECT
            t.id,
            t.user_id,
            t.category_id,
            c.name AS category_name,
            t.type,
            t.amount,
            t.description,
            t.transaction_date,
            t.created_at,
            t.updated_at
        FROM transactions t
        JOIN categories c ON t.category_id = c.id
        WHERE t.user_id = ?
    `;

    const params = [userId];

    // Filter by transaction type
    if (filters.type) {
        sql += ' AND t.type = ?';
        params.push(filters.type);
    }

    // Filter by category
    if (filters.categoryId) {
        sql += ' AND t.category_id = ?';
        params.push(filters.categoryId);
    }

    // Filter by start date
    if (filters.startDate) {
        sql += ' AND t.transaction_date >= ?';
        params.push(filters.startDate);
    }

    // Filter by end date
    if (filters.endDate) {
        sql += ' AND t.transaction_date <= ?';
        params.push(filters.endDate);
    }

    // Search transaction description or category name
    if (filters.search) {
        sql += ' AND (t.description LIKE ? OR c.name LIKE ?)';
        const searchTerm = `%${filters.search}%`;
        params.push(searchTerm, searchTerm);
    }

    // Sorting: only allow predefined columns
    const sortColumns = {
        date: 't.transaction_date',
        amount: 't.amount'
    };

    const sortColumn = sortColumns[filters.sortBy] || 't.transaction_date';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';

    sql += ` ORDER BY ${sortColumn} ${sortOrder}`;

    // Pagination.
    // TiDB rejects LIMIT/OFFSET as bound parameters in a prepared statement
    // ("Incorrect arguments to LIMIT"), even though regular MySQL allows it.
    // filters.limit/offset are already coerced with Number() and clamped
    // with Math.min() by transactionService, so it's safe to inline them
    // as integers here rather than passing them as placeholder values.
    const safeLimit = Number.isInteger(filters.limit) ? filters.limit : 20;
    const safeOffset = Number.isInteger(filters.offset) ? filters.offset : 0;
    sql += ` LIMIT ${safeLimit} OFFSET ${safeOffset}`;

    const [rows] = await pool.execute(sql, params);

    return rows;
};

// Get one transaction belonging to a specific user
const findByIdAndUser = async (transactionId, userId) => {
    const [rows] = await pool.execute(
        `SELECT
            t.id,
            t.user_id,
            t.category_id,
            c.name AS category_name,
            t.type,
            t.amount,
            t.description,
            t.transaction_date,
            t.created_at,
            t.updated_at
         FROM transactions t
         JOIN categories c ON t.category_id = c.id
         WHERE t.id = ? AND t.user_id = ?`,
        [transactionId, userId]
    );

    return rows[0] || null;
};

// Check whether a category exists and matches the transaction type
const findCategoryByIdAndType = async (categoryId, type) => {
    const [rows] = await pool.execute(
        `SELECT id, name, type, is_active
         FROM categories
         WHERE id = ? AND type = ?`,
        [categoryId, type]
    );

    return rows[0] || null;
};

// Create a transaction
const create = async (transaction) => {
    const {
        userId,
        categoryId,
        type,
        amount,
        description,
        transactionDate
    } = transaction;

    const [result] = await pool.execute(
        `INSERT INTO transactions
            (user_id, category_id, type, amount, description, transaction_date)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
            userId,
            categoryId,
            type,
            amount,
            description || null,
            transactionDate
        ]
    );

    return result.insertId;
};

// Update a transaction belonging to a specific user
const update = async (transactionId, userId, transaction) => {
    const {
        categoryId,
        type,
        amount,
        description,
        transactionDate
    } = transaction;

    const [result] = await pool.execute(
        `UPDATE transactions
         SET category_id = ?,
             type = ?,
             amount = ?,
             description = ?,
             transaction_date = ?
         WHERE id = ? AND user_id = ?`,
        [
            categoryId,
            type,
            amount,
            description || null,
            transactionDate,
            transactionId,
            userId
        ]
    );

    return result.affectedRows;
};

// Delete a transaction belonging to a specific user
const remove = async (transactionId, userId) => {
    const [result] = await pool.execute(
        `DELETE FROM transactions
         WHERE id = ? AND user_id = ?`,
        [transactionId, userId]
    );

    return result.affectedRows;
};

module.exports = {
    findAllByUser,
    findByIdAndUser,
    findCategoryByIdAndType,
    create,
    update,
    remove
};
