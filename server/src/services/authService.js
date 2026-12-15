const crypto = require('crypto');
const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const emailVerificationModel = require('../models/emailVerificationModel');
const { sendVerificationCode } = require('../utils/mailer');
const { HttpError, conflict } = require('../utils/httpError');

const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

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

// ---------- Email verification ----------

// Mail problems (bad SMTP settings, unreachable server) are reported as one clear error
const deliverCode = async (email, username, code) => {
    try {
        await sendVerificationCode(email, username, code, CODE_TTL_MINUTES);
    } catch (error) {
        console.error('Could not send verification email:', error.message);
        throw new HttpError(502, 'Could not send the verification email. Please try again later.');
    }
};

const generateCode = () =>
    String(crypto.randomInt(0, 1000000)).padStart(6, '0');

// Keyed hash so a leaked table does not reveal the codes
const hashCode = (email, code) =>
    crypto
        .createHmac('sha256', process.env.JWT_SECRET)
        .update(`${email}:${code}`)
        .digest('hex');

const codesMatch = (email, code, expectedHash) => {
    const actual = Buffer.from(hashCode(email, String(code)), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');

    return actual.length === expected.length &&
        crypto.timingSafeEqual(actual, expected);
};

// Step 1 of sign up: check the details, store them as pending and email a code.
// No user is created yet.
const startRegistration = async (username, email, password) => {
    if (await findUserByEmail(email)) {
        throw conflict('This email is already registered.');
    }

    if (await findUserByUsername(username)) {
        throw conflict('This username is already taken.');
    }

    const pending = await emailVerificationModel.findByEmail(email);

    if (pending && pending.seconds_since_sent < RESEND_COOLDOWN_SECONDS) {
        throw new HttpError(
            429,
            `Please wait ${RESEND_COOLDOWN_SECONDS - pending.seconds_since_sent} seconds before requesting a new code.`
        );
    }

    const code = generateCode();
    const passwordHash = await bcrypt.hash(password, 10);

    await emailVerificationModel.upsert({
        email,
        username,
        passwordHash,
        codeHash: hashCode(email, code),
        ttlMinutes: CODE_TTL_MINUTES
    });

    await deliverCode(email, username, code);
};

const resendCode = async (email) => {
    const pending = await emailVerificationModel.findByEmail(email);

    if (!pending) {
        throw new HttpError(404, 'No pending sign up for this email. Please register again.');
    }

    if (pending.seconds_since_sent < RESEND_COOLDOWN_SECONDS) {
        throw new HttpError(
            429,
            `Please wait ${RESEND_COOLDOWN_SECONDS - pending.seconds_since_sent} seconds before requesting a new code.`
        );
    }

    const code = generateCode();

    await emailVerificationModel.replaceCode(
        email,
        hashCode(email, code),
        CODE_TTL_MINUTES
    );

    await deliverCode(email, pending.username, code);
};

// Step 2 of sign up: check the code and create the real account
const verifyRegistration = async (email, code) => {
    const pending = await emailVerificationModel.findByEmail(email);

    if (!pending) {
        throw new HttpError(404, 'No pending sign up for this email. Please register again.');
    }

    if (pending.is_expired) {
        await emailVerificationModel.remove(email);
        throw new HttpError(400, 'The code has expired. Please register again.');
    }

    if (pending.attempts >= MAX_ATTEMPTS) {
        await emailVerificationModel.remove(email);
        throw new HttpError(429, 'Too many incorrect attempts. Please register again.');
    }

    if (!/^\d{6}$/.test(String(code)) || !codesMatch(email, code, pending.code_hash)) {
        await emailVerificationModel.incrementAttempts(email);
        throw new HttpError(400, 'Incorrect verification code.');
    }

    let userId;

    try {
        const [result] = await pool.execute(
            `INSERT INTO users (username, email, password_hash, role)
             VALUES (?, ?, ?, 'user')`,
            [pending.username, pending.email, pending.password_hash]
        );

        userId = result.insertId;
    } catch (error) {
        // Someone took the username or email while this sign up was pending
        if (error.code === 'ER_DUP_ENTRY') {
            await emailVerificationModel.remove(email);
            throw conflict('This email or username is already registered. Please register again.');
        }

        throw error;
    }

    await emailVerificationModel.remove(email);

    return userId;
};

module.exports = {
    startRegistration,
    resendCode,
    verifyRegistration,
    registerUser,
    findUserByEmail,
    findUserByUsername,
    findUserById
};