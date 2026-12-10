const pool = require('../config/db');

// Get categories, optionally of one type. Inactive categories are left out
// unless includeInactive is set (for filtering existing records).
const findAll = async (type = null, includeInactive = false) => {
    let sql = `
        SELECT id, name, type, is_active
        FROM categories
    `;

    const conditions = [];
    const params = [];

    if (type) {
        conditions.push('type = ?');
        params.push(type);
    }

    if (!includeInactive) {
        conditions.push('is_active = 1');
    }

    if (conditions.length > 0) {
        sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' ORDER BY type ASC, name ASC';

    const [rows] = await pool.execute(sql, params);

    return rows.map((row) => ({
        ...row,
        is_active: Boolean(row.is_active)
    }));
};

module.exports = {
    findAll
};
