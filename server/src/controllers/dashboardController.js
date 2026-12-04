const dashboardService = require('../services/dashboardService');

const getDashboard = async (req, res) => {
    try {
        const data = await dashboardService.getDashboardData(req.user.id);

        return res.status(200).json({
            message: 'Dashboard data retrieved successfully.',
            data
        });
    } catch (error) {
        console.error('Dashboard API error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve dashboard data.'
        });
    }
};

module.exports = {
    getDashboard
};