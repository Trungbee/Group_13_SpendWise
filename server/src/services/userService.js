const bcrypt = require('bcryptjs');

const userModel = require('../models/userModel');
const { notFound, conflict } = require('../utils/httpError');
const {
    validateUsername,
    validateEmail,
    validatePassword
} = require('../utils/accountValidators');

const getProfile = async (userId) => {
    const profile = await userModel.findProfileById(userId);

    if (!profile) {
        throw notFound('User not found.');
    }

    return profile;
};

// Update username and email; both must stay unique across accounts
const updateProfile = async (userId, data = {}) => {
    const username = validateUsername(data.username);
    const email = validateEmail(data.email);

    if (await userModel.findOtherUserByUsername(username, userId)) {
        throw conflict('This username is already taken.');
    }

    if (await userModel.findOtherUserByEmail(email, userId)) {
        throw conflict('This email is already registered.');
    }

    try {
        await userModel.updateProfile(userId, { username, email });
    } catch (error) {
        // Another account took the same value at the same moment
        if (error.code === 'ER_DUP_ENTRY') {
            throw conflict('This username or email is already in use.');
        }

        throw error;
    }

    return await getProfile(userId);
};

// Change the password after checking the current one.
// A wrong current password is a 400, not a 401: the session itself is valid,
// and the client logs the user out on any 401.
const changePassword = async (userId, data = {}) => {
    const { currentPassword, newPassword } = data;

    if (typeof currentPassword !== 'string' || !currentPassword) {
        throw new Error('Current password is required.');
    }

    validatePassword(newPassword, 'New password');

    const passwordHash = await userModel.findPasswordHashById(userId);

    if (!passwordHash) {
        throw notFound('User not found.');
    }

    const matches = await bcrypt.compare(currentPassword, passwordHash);

    if (!matches) {
        throw new Error('Current password is incorrect.');
    }

    if (await bcrypt.compare(newPassword, passwordHash)) {
        throw new Error('New password must be different from the current password.');
    }

    const newHash = await bcrypt.hash(newPassword, 10);

    await userModel.updatePasswordHash(userId, newHash);
};

module.exports = {
    getProfile,
    updateProfile,
    changePassword
};
