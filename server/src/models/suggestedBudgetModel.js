const pool = require('../config/db');

const toRange = (row) => ({
    id: row.id,
    name: row.name,
    min_income: Number(row.min_income),
    max_income: row.max_income === null ? null : Number(row.max_income),
    is_active: Boolean(row.is_active)
});

const toPlan = (row) => ({
    id: row.id,
    range_id: row.range_id,
    name: row.name,
    description: row.description,
    is_active: Boolean(row.is_active)
});

const toItem = (row) => ({
    id: row.id,
    plan_id: row.plan_id,
    category_id: row.category_id,
    category_name: row.category_name,
    category_is_active: Boolean(row.category_is_active),
    amount: Number(row.amount)
});

// ---------- Reading ----------

const findAllRanges = async () => {
    const [rows] = await pool.execute(
        'SELECT * FROM suggested_income_ranges ORDER BY min_income ASC, id ASC'
    );

    return rows.map(toRange);
};

const findAllPlans = async () => {
    const [rows] = await pool.execute(
        'SELECT * FROM suggested_plans ORDER BY name ASC, id ASC'
    );

    return rows.map(toPlan);
};

const findAllItems = async () => {
    const [rows] = await pool.execute(
        `SELECT i.id, i.plan_id, i.category_id, i.amount,
                c.name AS category_name, c.is_active AS category_is_active
         FROM suggested_plan_items i
         JOIN categories c ON c.id = i.category_id
         ORDER BY c.name ASC`
    );

    return rows.map(toItem);
};

const findRangeById = async (id) => {
    const [rows] = await pool.execute(
        'SELECT * FROM suggested_income_ranges WHERE id = ?',
        [id]
    );

    return rows[0] ? toRange(rows[0]) : null;
};

const findPlanById = async (id) => {
    const [rows] = await pool.execute(
        'SELECT * FROM suggested_plans WHERE id = ?',
        [id]
    );

    return rows[0] ? toPlan(rows[0]) : null;
};

const findItemsByPlan = async (planId) => {
    const [rows] = await pool.execute(
        `SELECT i.id, i.plan_id, i.category_id, i.amount,
                c.name AS category_name, c.is_active AS category_is_active
         FROM suggested_plan_items i
         JOIN categories c ON c.id = i.category_id
         WHERE i.plan_id = ?
         ORDER BY c.name ASC`,
        [planId]
    );

    return rows.map(toItem);
};

// Another range that shares any income with [min, max). max = null means no upper limit.
const findOverlappingRange = async (min, max, excludeId = 0) => {
    const [rows] = await pool.execute(
        `SELECT id, name FROM suggested_income_ranges
         WHERE id <> ?
           AND (? IS NULL OR min_income < ?)
           AND (max_income IS NULL OR max_income > ?)
         LIMIT 1`,
        [excludeId, max, max, min]
    );

    return rows[0] || null;
};

// ---------- Ranges ----------

const insertRange = async ({ name, min, max, isActive }) => {
    const [result] = await pool.execute(
        `INSERT INTO suggested_income_ranges (name, min_income, max_income, is_active)
         VALUES (?, ?, ?, ?)`,
        [name, min, max, isActive ? 1 : 0]
    );

    return result.insertId;
};

const updateRange = async (id, { name, min, max, isActive }) => {
    await pool.execute(
        `UPDATE suggested_income_ranges
         SET name = ?, min_income = ?, max_income = ?, is_active = ?
         WHERE id = ?`,
        [name, min, max, isActive ? 1 : 0, id]
    );
};

const deleteRange = async (id) => {
    await pool.execute('DELETE FROM suggested_income_ranges WHERE id = ?', [id]);
};

// ---------- Plans (saved together with their items) ----------

const withTransaction = async (work) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();
        const result = await work(connection);
        await connection.commit();

        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const insertItems = async (connection, planId, items) => {
    for (const item of items) {
        await connection.execute(
            `INSERT INTO suggested_plan_items (plan_id, category_id, amount)
             VALUES (?, ?, ?)`,
            [planId, item.categoryId, item.amount]
        );
    }
};

const insertPlan = ({ rangeId, name, description, isActive, items }) =>
    withTransaction(async (connection) => {
        const [result] = await connection.execute(
            `INSERT INTO suggested_plans (range_id, name, description, is_active)
             VALUES (?, ?, ?, ?)`,
            [rangeId, name, description, isActive ? 1 : 0]
        );

        await insertItems(connection, result.insertId, items);

        return result.insertId;
    });

const updatePlan = (id, { name, description, isActive, items }) =>
    withTransaction(async (connection) => {
        await connection.execute(
            `UPDATE suggested_plans
             SET name = ?, description = ?, is_active = ?
             WHERE id = ?`,
            [name, description, isActive ? 1 : 0, id]
        );

        await connection.execute(
            'DELETE FROM suggested_plan_items WHERE plan_id = ?',
            [id]
        );

        await insertItems(connection, id, items);
    });

const deletePlan = async (id) => {
    await pool.execute('DELETE FROM suggested_plans WHERE id = ?', [id]);
};

// ---------- Importing into a user's budgets ----------

// Write the plan's amounts as budgets in one database transaction.
// overwrite=false keeps budgets the user already has for that category and month.
const applyToBudgets = (userId, month, year, items, overwrite) =>
    withTransaction(async (connection) => {
        const [existingRows] = await connection.execute(
            `SELECT id, category_id FROM budgets
             WHERE user_id = ? AND budget_month = ? AND budget_year = ?
             FOR UPDATE`,
            [userId, month, year]
        );

        const existing = new Map(existingRows.map((r) => [r.category_id, r.id]));
        const result = { created: 0, updated: 0, skipped: 0 };

        for (const item of items) {
            const budgetId = existing.get(item.category_id);

            if (budgetId === undefined) {
                await connection.execute(
                    `INSERT INTO budgets
                        (user_id, category_id, amount, budget_month, budget_year)
                     VALUES (?, ?, ?, ?, ?)`,
                    [userId, item.category_id, item.amount, month, year]
                );
                result.created += 1;
            } else if (overwrite) {
                await connection.execute(
                    'UPDATE budgets SET amount = ? WHERE id = ? AND user_id = ?',
                    [item.amount, budgetId, userId]
                );
                result.updated += 1;
            } else {
                result.skipped += 1;
            }
        }

        return result;
    });

module.exports = {
    findAllRanges,
    findAllPlans,
    findAllItems,
    findRangeById,
    findPlanById,
    findItemsByPlan,
    findOverlappingRange,
    insertRange,
    updateRange,
    deleteRange,
    insertPlan,
    updatePlan,
    deletePlan,
    applyToBudgets
};
