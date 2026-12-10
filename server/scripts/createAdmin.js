// Create an admin account, or promote an existing account to admin.
//
// Usage (from the server directory):
//   npm run create-admin -- <username> <email>
//
// The password is asked for at a hidden prompt so it does not end up in
// shell history. If the email already belongs to an account, that account
// is promoted to admin and re-activated; its password is not changed.

require('dotenv').config();

const readline = require('readline');
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// When input is piped, read it through one shared line iterator:
// a separate reader per prompt would swallow the lines meant for later prompts
let pipedLines = null;

const readPipedLine = async () => {
    if (!pipedLines) {
        pipedLines = readline
            .createInterface({ input: process.stdin, crlfDelay: Infinity })
            [Symbol.asyncIterator]();
    }

    const { value, done } = await pipedLines.next();

    if (done) {
        throw new Error('Not enough input lines: expected password and confirmation.');
    }

    return value;
};

// Read a line without echoing it when running in a terminal
const askHidden = (question) => {
    const input = process.stdin;

    if (!input.isTTY) {
        process.stdout.write(question + '\n');
        return readPipedLine();
    }

    return new Promise((resolve) => {
        process.stdout.write(question);

        let value = '';
        input.setRawMode(true);
        input.resume();
        input.setEncoding('utf8');

        const onData = (char) => {
            if (char === '\r' || char === '\n') {
                input.setRawMode(false);
                input.pause();
                input.removeListener('data', onData);
                process.stdout.write('\n');
                resolve(value);
            } else if (char === '\u0003') {
                // Ctrl+C
                process.stdout.write('\n');
                process.exit(1);
            } else if (char === '\u007f' || char === '\b') {
                value = value.slice(0, -1);
            } else {
                value += char;
            }
        };

        input.on('data', onData);
    });
};

const main = async () => {
    const [username, rawEmail] = process.argv.slice(2);

    if (!username || !rawEmail) {
        throw new Error('Usage: npm run create-admin -- <username> <email>');
    }

    const email = rawEmail.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email)) {
        throw new Error('Please enter a valid email address.');
    }

    const [existing] = await pool.execute(
        'SELECT id, role, status FROM users WHERE email = ?',
        [email]
    );

    if (existing.length > 0) {
        await pool.execute(
            `UPDATE users
             SET role = 'admin', status = 'active'
             WHERE id = ?`,
            [existing[0].id]
        );

        console.log(`Account ${email} is now an active admin.`);
        return;
    }

    if (username.trim().length < 3) {
        throw new Error('Username must contain at least 3 characters.');
    }

    const password = await askHidden('Password (at least 8 characters): ');

    if (password.length < 8) {
        throw new Error('Password must contain at least 8 characters.');
    }

    const confirmation = await askHidden('Confirm password: ');

    if (password !== confirmation) {
        throw new Error('Passwords do not match.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
        await pool.execute(
            `INSERT INTO users (username, email, password_hash, role)
             VALUES (?, ?, ?, 'admin')`,
            [username.trim(), email, passwordHash]
        );
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw new Error('This username is already taken.');
        }

        throw error;
    }

    console.log(`Admin account ${email} created.`);
};

main()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
