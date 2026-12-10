const adminService = require('../services/adminService');

// GET /api/admin/stats
const getSystemStats = async (req, res) => {
    try {
        const stats = await adminService.getSystemStats();

        return res.status(200).json({
            message: 'System statistics retrieved successfully.',
            data: stats
        });
    } catch (error) {
        console.error('Admin API error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve system statistics.'
        });
    }
};

module.exports = {
    getSystemStats
};
