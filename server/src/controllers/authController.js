const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const authService = require('../services/authService');
const passwordResetService = require('../services/passwordResetService');
const { sendError } = require('../utils/httpError');
const {
    validateUsername,
    validateEmail,
    validatePassword
} = require('../utils/accountValidators');

const register = async (req, res) => {
    try {
        const { username: rawUsername, email: rawEmail, password: rawPassword } =
            req.body || {};

        if (!rawUsername || !rawEmail || !rawPassword) {
            return res.status(400).json({
                message: 'Username, email and password are required.'
            });
        }

        let username;
        let email;
        let password;

        try {
            username = validateUsername(rawUsername);
            email = validateEmail(rawEmail);
            password = validatePassword(rawPassword);
        } catch (validationError) {
            return res.status(400).json({
                message: validationError.message
            });
        }

        await authService.startRegistration(username, email, password);

        return res.status(200).json({
            message: 'A verification code has been sent to your email.',
            email
        });

    } catch (error) {
        return sendError(res, error, 'Registration');
    }
};

const verifyEmail = async (req, res) => {
    try {
        const { email: rawEmail, code } = req.body || {};

        if (!rawEmail || !code) {
            return res.status(400).json({
                message: 'Email and verification code are required.'
            });
        }

        const email = validateEmail(rawEmail);

        const userId = await authService.verifyRegistration(email, code);

        return res.status(201).json({
            message: 'Email verified. Account registered successfully.',
            userId
        });

    } catch (error) {
        return sendError(res, error, 'Verify email');
    }
};

const resendCode = async (req, res) => {
    try {
        const { email: rawEmail } = req.body || {};

        if (!rawEmail) {
            return res.status(400).json({
                message: 'Email is required.'
            });
        }

        await authService.resendCode(validateEmail(rawEmail));

        return res.status(200).json({
            message: 'A new verification code has been sent to your email.'
        });

    } catch (error) {
        return sendError(res, error, 'Resend code');
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required.'
            });
        }

        const user = await authService.findUserByEmail(
            email.trim().toLowerCase()
        );

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        if (user.status !== 'active') {
            return res.status(403).json({
                message: 'Your account has been disabled.'
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '1d'
            }
        );

        return res.status(200).json({
            message: 'Login successful.',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            message: 'An error occurred during login.'
        });
    }
};

const forgotPassword = async (req, res) => {
    try {
        await passwordResetService.requestReset(req.body?.email);

        // Same answer whether or not the email has an account
        return res.status(200).json({
            message: 'If an active account uses this email, a reset code has been sent to it.'
        });

    } catch (error) {
        return sendError(res, error, 'Forgot password');
    }
};

const resetPassword = async (req, res) => {
    try {
        await passwordResetService.resetPassword(req.body || {});

        return res.status(200).json({
            message: 'Password reset successfully. You can now log in.'
        });

    } catch (error) {
        return sendError(res, error, 'Reset password');
    }
};

const getMe = async (req, res) => {
    try {
        const user = await authService.findUserById(req.user.id);

        if (!user || user.status !== 'active') {
            return res.status(401).json({
                message: 'User account not found or inactive.'
            });
        }

        return res.status(200).json({
            user
        });

    } catch (error) {
        console.error('Get profile error:', error.message);

        return res.status(500).json({
            message: 'Could not retrieve user profile.'
        });
    }
};

module.exports = {
    register,
    verifyEmail,
    resendCode,
    login,
    forgotPassword,
    resetPassword,
    getMe
};