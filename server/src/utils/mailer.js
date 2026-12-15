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

const sendMail = async ({ to, subject, text, html }) => {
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

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

module.exports = { sendVerificationCode };
