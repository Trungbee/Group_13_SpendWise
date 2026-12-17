const pool = require('../config/db');

// Time is compared inside MySQL (NOW()) so Node and MySQL time zones can't disagree
const findByUserId = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT user_id, code_hash, attempts,
                TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent,
                IF(count_started_at < DATE_SUB(NOW(), INTERVAL 1 DAY), 0, sent_count)
                    AS sent_last_day
         FROM password_resets
         WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
};

// Store a new code (replacing any earlier one) with a fresh attempt counter.
// sent_count restarts once its 24-hour window is over.
const saveCode = async (userId, codeHash, ttlMinutes) => {
    await pool.execute(
        `INSERT INTO password_resets
             (user_id, code_hash, attempts, expires_at, last_sent_at, sent_count, count_started_at)
         VALUES (?, ?, 0, DATE_ADD(NOW(), INTERVAL ? MINUTE), NOW(), 1, NOW())
         ON DUPLICATE KEY UPDATE
             code_hash = VALUES(code_hash),
             attempts = 0,
             expires_at = VALUES(expires_at),
             last_sent_at = NOW(),
             sent_count = IF(count_started_at < DATE_SUB(NOW(), INTERVAL 1 DAY), 1, sent_count + 1),
             count_started_at = IF(count_started_at < DATE_SUB(NOW(), INTERVAL 1 DAY), NOW(), count_started_at)`,
        [userId, codeHash, ttlMinutes]
    );
};

// Use up one attempt. Returns false if the code is missing, expired or has no
// attempts left. Done in one statement so parallel guesses can't pass the limit.
const claimAttempt = async (userId, maxAttempts) => {
    const [result] = await pool.execute(
        `UPDATE password_resets
         SET attempts = attempts + 1
         WHERE user_id = ? AND attempts < ? AND expires_at >= NOW()`,
        [userId, maxAttempts]
    );

    return result.affectedRows === 1;
};

// Returns false if this code was already used or replaced
const consumeCode = async (userId, codeHash) => {
    const [result] = await pool.execute(
        'DELETE FROM password_resets WHERE user_id = ? AND code_hash = ?',
        [userId, codeHash]
    );

    return result.affectedRows === 1;
};

module.exports = {
    findByUserId,
    saveCode,
    claimAttempt,
    consumeCode
};
