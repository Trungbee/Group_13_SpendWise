const pool = require('../config/db');

// Get all available categories
const findAll = async (type = null) => {
    let sql = `
        SELECT id, name, type
        FROM categories
    `;

    const params = [];

    if (type) {
        sql += ' WHERE type = ?';
        params.push(type);
    }

    sql += ' ORDER BY type ASC, name ASC';

    const [rows] = await pool.execute(sql, params);

    return rows;
};

module.exports = {
    findAll
};