const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const authService = require('../services/authService');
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

        const existingUser = await authService.findUserByEmail(email);

        if (existingUser) {
            return res.status(409).json({
                message: 'This email is already registered.'
            });
        }

        const existingUsername = await authService.findUserByUsername(username);

        if (existingUsername) {
            return res.status(409).json({
                message: 'This username is already taken.'
            });
        }

        let userId;

        try {
            userId = await authService.registerUser(
                username,
                email,
                password
            );
        } catch (error) {
            // Two sign-ups with the same email or username at the same moment
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    message: 'This email or username is already registered.'
                });
            }

            throw error;
        }

        return res.status(201).json({
            message: 'Account registered successfully.',
            userId
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        return res.status(500).json({
            message: 'An error occurred during registration.'
        });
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
    login,
    getMe
};