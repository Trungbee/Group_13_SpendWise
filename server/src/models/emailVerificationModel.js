const pool = require('../config/db');

// Time is compared inside MySQL (NOW()) so Node and MySQL time zones can't disagree
const findByEmail = async (email) => {
    const [rows] = await pool.execute(
        `SELECT email, username, password_hash, code_hash, attempts,
                (expires_at < NOW()) AS is_expired,
                TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent
         FROM email_verifications
         WHERE email = ?`,
        [email]
    );

    return rows[0] || null;
};

// Create the pending sign up, or replace an earlier one for the same email
// (a new code and a fresh attempt counter)
const upsert = async ({ email, username, passwordHash, codeHash, ttlMinutes }) => {
    await pool.execute(
        `INSERT INTO email_verifications
             (email, username, password_hash, code_hash, attempts, expires_at, last_sent_at)
         VALUES (?, ?, ?, ?, 0, DATE_ADD(NOW(), INTERVAL ? MINUTE), NOW())
         ON DUPLICATE KEY UPDATE
             username = VALUES(username),
             password_hash = VALUES(password_hash),
             code_hash = VALUES(code_hash),
             attempts = 0,
             expires_at = VALUES(expires_at),
             last_sent_at = NOW()`,
        [email, username, passwordHash, codeHash, ttlMinutes]
    );
};

const replaceCode = async (email, codeHash, ttlMinutes) => {
    await pool.execute(
        `UPDATE email_verifications
         SET code_hash = ?, attempts = 0,
             expires_at = DATE_ADD(NOW(), INTERVAL ? MINUTE),
             last_sent_at = NOW()
         WHERE email = ?`,
        [codeHash, ttlMinutes, email]
    );
};

const incrementAttempts = async (email) => {
    await pool.execute(
        'UPDATE email_verifications SET attempts = attempts + 1 WHERE email = ?',
        [email]
    );
};

const remove = async (email) => {
    await pool.execute(
        'DELETE FROM email_verifications WHERE email = ?',
        [email]
    );
};

module.exports = {
    findByEmail,
    upsert,
    replaceCode,
    incrementAttempts,
    remove
};
