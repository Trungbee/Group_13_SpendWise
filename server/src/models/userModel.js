const pool = require('../config/db');

// Public profile fields (never the password hash)
const findProfileById = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT id, username, email, role, status, created_at, updated_at
         FROM users
         WHERE id = ?`,
        [userId]
    );

    return rows[0] || null;
};

const findPasswordHashById = async (userId) => {
    const [rows] = await pool.execute(
        'SELECT password_hash FROM users WHERE id = ?',
        [userId]
    );

    return rows[0] ? rows[0].password_hash : null;
};

// Is the username or email used by an account other than this one?
const findOtherUserByUsername = async (username, userId) => {
    const [rows] = await pool.execute(
        'SELECT id FROM users WHERE username = ? AND id <> ?',
        [username, userId]
    );

    return rows[0] || null;
};

const findOtherUserByEmail = async (email, userId) => {
    const [rows] = await pool.execute(
        'SELECT id FROM users WHERE email = ? AND id <> ?',
        [email, userId]
    );

    return rows[0] || null;
};

const updateProfile = async (userId, { username, email }) => {
    const [result] = await pool.execute(
        `UPDATE users
         SET username = ?, email = ?
         WHERE id = ?`,
        [username, email, userId]
    );

    return result.affectedRows;
};

const updatePasswordHash = async (userId, passwordHash) => {
    const [result] = await pool.execute(
        'UPDATE users SET password_hash = ? WHERE id = ?',
        [passwordHash, userId]
    );

    return result.affectedRows;
};

module.exports = {
    findProfileById,
    findPasswordHashById,
    findOtherUserByUsername,
    findOtherUserByEmail,
    updateProfile,
    updatePasswordHash
};
