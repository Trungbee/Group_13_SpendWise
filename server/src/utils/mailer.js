const nodemailer = require('nodemailer');

// SMTP settings come from .env (see .env.example).
// If SMTP_HOST is not set and we are not in production, the email is
// printed to the server console instead, so the project still runs for
// development without a mail account.
let transporter = null;

const getTransporter = () => {
    if (transporter) {
        return transporter;
    }

    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });

    return transporter;
};

// Cloud hosts such as Render's free tier block outbound SMTP ports, so when
// BREVO_API_KEY is set the email is sent over HTTPS (port 443) via Brevo's API.
// BREVO_SENDER_EMAIL must be a sender verified in the Brevo dashboard.
const sendWithBrevo = async ({ to, subject, text, html }) => {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
            'api-key': process.env.BREVO_API_KEY,
            'Content-Type': 'application/json',
            Accept: 'application/json'
        },
        body: JSON.stringify({
            sender: {
                name: process.env.BREVO_SENDER_NAME || 'SpendWise',
                email: process.env.BREVO_SENDER_EMAIL
            },
            to: [{ email: to }],
            subject,
            textContent: text,
            htmlContent: html
        })
    });

    if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Brevo email failed (${response.status}): ${detail}`);
    }
};

const sendMail = async ({ to, subject, text, html }) => {
    if (process.env.BREVO_API_KEY) {
        await sendWithBrevo({ to, subject, text, html });
        return;
    }

    if (!process.env.SMTP_HOST) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('SMTP is not configured.');
        }

        console.log(`[DEV MAIL] To: ${to}\nSubject: ${subject}\n${text}\n`);
        return;
    }

    await getTransporter().sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
        html
    });
};

const sendVerificationCode = async (email, username, code, minutes) => {
    await sendMail({
        to: email,
        subject: 'Your SpendWise verification code',
        text:
            `Hi ${username},\n\n` +
            `Your SpendWise verification code is: ${code}\n\n` +
            `It expires in ${minutes} minutes. ` +
            `If you did not sign up, you can ignore this email.`,
        html:
            `<p>Hi ${escapeHtml(username)},</p>` +
            `<p>Your SpendWise verification code is:</p>` +
            `<p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>` +
            `<p>It expires in ${minutes} minutes. ` +
            `If you did not sign up, you can ignore this email.</p>`
    });
};

const sendPasswordResetCode = async (email, username, code, minutes) => {
    await sendMail({
        to: email,
        subject: 'Reset your SpendWise password',
        text:
            `Hi ${username},\n\n` +
            `Your SpendWise password reset code is: ${code}\n\n` +
            `It expires in ${minutes} minutes. Do not share it with anyone. ` +
            `If you did not ask to reset your password, you can ignore this email.`,
        html:
            `<p>Hi ${escapeHtml(username)},</p>` +
            `<p>Your SpendWise password reset code is:</p>` +
            `<p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>` +
            `<p>It expires in ${minutes} minutes. Do not share it with anyone. ` +
            `If you did not ask to reset your password, you can ignore this email.</p>`
    });
};

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

module.exports = { sendVerificationCode, sendPasswordResetCode };
