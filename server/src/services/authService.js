const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const registerUser = async (username, email, password) => {
    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
        `INSERT INTO users (username, email, password_hash, role)
         VALUES (?, ?, ?, 'user')`,
        [username, email, passwordHash]
    );

    return result.insertId;
};

const findUserByEmail = async (email) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE email = ?',
        [email]
    );

    return rows[0];
};

const findUserByUsername = async (username) => {
    const [rows] = await pool.execute(
        'SELECT id FROM users WHERE username = ?',
        [username]
    );

    return rows[0];
};

const findUserById = async (id) => {
    const [rows] = await pool.execute(
        `SELECT id, username, email, role, status, created_at
         FROM users WHERE id = ?`,
        [id]
    );

    return rows[0];
};

module.exports = {
    registerUser,
    findUserByEmail,
    findUserByUsername,
    findUserById
};