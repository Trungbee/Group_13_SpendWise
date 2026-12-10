// Account field rules shared by registration and profile updates.
// Each function throws an Error with a user-facing message, or returns
// the cleaned value. Length limits match the users table columns.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateUsername = (username) => {
    if (typeof username !== 'string' || !username.trim()) {
        throw new Error('Username is required.');
    }

    const value = username.trim();

    if (value.length < 3) {
        throw new Error('Username must contain at least 3 characters.');
    }

    if (value.length > 50) {
        throw new Error('Username can have at most 50 characters.');
    }

    return value;
};

const validateEmail = (email) => {
    if (typeof email !== 'string' || !email.trim()) {
        throw new Error('Email is required.');
    }

    const value = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(value)) {
        throw new Error('Please enter a valid email address.');
    }

    if (value.length > 100) {
        throw new Error('Email can have at most 100 characters.');
    }

    return value;
};

// bcrypt only uses the first 72 bytes of a password
const validatePassword = (password, fieldName = 'Password') => {
    if (typeof password !== 'string' || !password) {
        throw new Error(`${fieldName} is required.`);
    }

    if (password.length < 8) {
        throw new Error(`${fieldName} must contain at least 8 characters.`);
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error(`${fieldName} can have at most 72 bytes.`);
    }

    return password;
};

module.exports = {
    validateUsername,
    validateEmail,
    validatePassword
};
