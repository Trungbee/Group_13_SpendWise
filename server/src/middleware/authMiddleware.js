const jwt = require('jsonwebtoken');
const authService = require('../services/authService');

const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Authentication token is required.'
        });
    }

    const token = authHeader.split(' ')[1];

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired authentication token.'
        });
    }

    try {
        // Read the account on every request so that a disabled account
        // or a changed role takes effect immediately, not when the token expires
        const user = await authService.findUserById(decoded.id);

        if (!user || user.status !== 'active') {
            return res.status(401).json({
                message: 'User account not found or inactive.'
            });
        }

        req.user = {
            id: user.id,
            role: user.role
        };

        next();

    } catch (error) {
        console.error('Authentication error:', error.message);

        return res.status(500).json({
            message: 'An internal server error occurred.'
        });
    }
};

module.exports = authenticateToken;
