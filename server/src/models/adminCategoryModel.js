const pool = require('../config/db');

// Categories with how many transactions and budgets use each one
const CATEGORY_WITH_USAGE = `
    SELECT
        c.id,
        c.name,
        c.type,
        c.is_active,
        c.created_at,
        c.updated_at,
        (SELECT COUNT(*) FROM transactions t WHERE t.category_id = c.id)
            AS transaction_count,
        (SELECT COUNT(*) FROM budgets b WHERE b.category_id = c.id)
            AS budget_count
    FROM categories c
`;

const toCategory = (row) => ({
    ...row,
    is_active: Boolean(row.is_active),
    transaction_count: Number(row.transaction_count),
    budget_count: Number(row.budget_count)
});

const findAll = async (type = null) => {
    const params = [];
    let sql = CATEGORY_WITH_USAGE;

    if (type) {
        sql += ' WHERE c.type = ?';
        params.push(type);
    }

    sql += ' ORDER BY c.type ASC, c.name ASC';

    const [rows] = await pool.execute(sql, params);

    return rows.map(toCategory);
};

const findById = async (categoryId) => {
    const [rows] = await pool.execute(
        `${CATEGORY_WITH_USAGE} WHERE c.id = ?`,
        [categoryId]
    );

    return rows[0] ? toCategory(rows[0]) : null;
};

// Another category with this name and type (names compare case-insensitively)
const findOtherByNameAndType = async (name, type, excludeId = 0) => {
    const [rows] = await pool.execute(
        `SELECT id FROM categories
         WHERE name = ? AND type = ? AND id <> ?`,
        [name, type, excludeId]
    );

    return rows[0] || null;
};

const create = async ({ name, type }) => {
    const [result] = await pool.execute(
        'INSERT INTO categories (name, type) VALUES (?, ?)',
        [name, type]
    );

    return result.insertId;
};

const update = async (categoryId, { name, type }) => {
    await pool.execute(
        'UPDATE categories SET name = ?, type = ? WHERE id = ?',
        [name, type, categoryId]
    );
};

const setActive = async (categoryId, isActive) => {
    await pool.execute(
        'UPDATE categories SET is_active = ? WHERE id = ?',
        [isActive ? 1 : 0, categoryId]
    );
};

const remove = async (categoryId) => {
    await pool.execute(
        'DELETE FROM categories WHERE id = ?',
        [categoryId]
    );
};

module.exports = {
    findAll,
    findById,
    findOtherByNameAndType,
    create,
    update,
    setActive,
    remove
};
