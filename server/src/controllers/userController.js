const userService = require('../services/userService');
const { sendError } = require('../utils/httpError');

// GET /api/users/me
const getProfile = async (req, res) => {
    try {
        const profile = await userService.getProfile(req.user.id);

        return res.status(200).json({
            message: 'Profile retrieved successfully.',
            data: profile
        });
    } catch (error) {
        return sendError(res, error, 'Get profile');
    }
};

// PUT /api/users/me
const updateProfile = async (req, res) => {
    try {
        const profile = await userService.updateProfile(
            req.user.id,
            req.body
        );

        return res.status(200).json({
            message: 'Profile updated successfully.',
            data: profile
        });
    } catch (error) {
        return sendError(res, error, 'Update profile');
    }
};

// PUT /api/users/me/password
const changePassword = async (req, res) => {
    try {
        await userService.changePassword(req.user.id, req.body);

        return res.status(200).json({
            message: 'Password changed successfully.'
        });
    } catch (error) {
        return sendError(res, error, 'Change password');
    }
};

module.exports = {
    getProfile,
    updateProfile,
    changePassword
};
