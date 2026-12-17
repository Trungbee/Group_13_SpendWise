const bcrypt = require('bcryptjs');

const authService = require('./authService');
const passwordResetModel = require('../models/passwordResetModel');
const userModel = require('../models/userModel');
const { sendPasswordResetCode } = require('../utils/mailer');
const { HttpError } = require('../utils/httpError');
const { validateEmail, validatePassword } = require('../utils/accountValidators');
const {
    CODE_TTL_MINUTES,
    MAX_ATTEMPTS,
    RESEND_COOLDOWN_SECONDS,
    generateCode,
    hashCode,
    codesMatch
} = require('../utils/verificationCode');

// Limits how many codes (and so how many guesses) one account gets in 24 hours
const MAX_CODES_PER_DAY = 10;

// Keeps reset codes separate from sign up codes for the same email
const codeSubject = (email) => `password-reset:${email}`;

const invalidCode = () =>
    new HttpError(400, 'The code is incorrect or has expired. Please check it or request a new one.');

const findActiveUser = async (email) => {
    const user = await authService.findUserByEmail(email);

    return user && user.status === 'active' ? user : null;
};

// Step 1: email a code. When nothing is sent (unknown email, disabled account,
// or a limit was reached) this returns normally, so the caller gives the same
// answer and does not reveal whether the email has an account.
const requestReset = async (rawEmail) => {
    const email = validateEmail(rawEmail);
    const user = await findActiveUser(email);

    if (!user) {
        return;
    }

    const previous = await passwordResetModel.findByUserId(user.id);

    if (
        previous &&
        (previous.seconds_since_sent < RESEND_COOLDOWN_SECONDS ||
            previous.sent_last_day >= MAX_CODES_PER_DAY)
    ) {
        return;
    }

    const code = generateCode();
    const codeHash = hashCode(codeSubject(email), code);

    await passwordResetModel.saveCode(user.id, codeHash, CODE_TTL_MINUTES);

    try {
        await sendPasswordResetCode(email, user.username, code, CODE_TTL_MINUTES);
    } catch (error) {
        console.error('Could not send password reset email:', error.message);

        // The code never arrived, so don't make the user wait to try again
        await passwordResetModel.consumeCode(user.id, codeHash);

        throw new HttpError(502, 'Could not send the email. Please try again later.');
    }
};

// Step 2: check the code and set the new password. Every failure about the
// code or the account gives the same message.
const resetPassword = async ({ email: rawEmail, code, newPassword }) => {
    const email = validateEmail(rawEmail);

    // Checked first so a weak password does not use up an attempt
    validatePassword(newPassword, 'New password');

    if (!/^\d{6}$/.test(String(code ?? ''))) {
        throw new Error('Please enter the 6-digit code.');
    }

    const user = await findActiveUser(email);

    if (!user || !(await passwordResetModel.claimAttempt(user.id, MAX_ATTEMPTS))) {
        throw invalidCode();
    }

    const reset = await passwordResetModel.findByUserId(user.id);

    if (!reset || !codesMatch(codeSubject(email), code, reset.code_hash)) {
        throw invalidCode();
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Each code works once
    if (!(await passwordResetModel.consumeCode(user.id, reset.code_hash))) {
        throw invalidCode();
    }

    await userModel.updatePasswordHash(user.id, passwordHash);
};

module.exports = {
    requestReset,
    resetPassword
};
