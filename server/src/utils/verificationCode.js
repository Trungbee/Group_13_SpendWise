const crypto = require('crypto');

// Rules shared by every code we email (sign up and password reset)
const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

const generateCode = () =>
    String(crypto.randomInt(0, 1000000)).padStart(6, '0');

// Keyed hash so a leaked table does not reveal the codes.
// `subject` ties the code to one email and one purpose.
const hashCode = (subject, code) =>
    crypto
        .createHmac('sha256', process.env.JWT_SECRET)
        .update(`${subject}:${code}`)
        .digest('hex');

const codesMatch = (subject, code, expectedHash) => {
    const actual = Buffer.from(hashCode(subject, String(code)), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');

    return actual.length === expected.length &&
        crypto.timingSafeEqual(actual, expected);
};

module.exports = {
    CODE_TTL_MINUTES,
    MAX_ATTEMPTS,
    RESEND_COOLDOWN_SECONDS,
    generateCode,
    hashCode,
    codesMatch
};
