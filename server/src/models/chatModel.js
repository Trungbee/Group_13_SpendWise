const pool = require('../config/db');

// How many chat messages the user has sent today
const getTodayUsage = async (userId) => {
    const [rows] = await pool.execute(
        'SELECT messages FROM chat_usage WHERE user_id = ? AND usage_date = CURDATE()',
        [userId]
    );

    return rows[0] ? rows[0].messages : 0;
};

// Add (or, with a negative number, give back) messages for today
const addUsage = async (userId, count) => {
    await pool.execute(
        `INSERT INTO chat_usage (user_id, usage_date, messages)
         VALUES (?, CURDATE(), GREATEST(?, 0))
         ON DUPLICATE KEY UPDATE messages = GREATEST(messages + ?, 0)`,
        [userId, count, count]
    );
};

module.exports = {
    getTodayUsage,
    addUsage
};
