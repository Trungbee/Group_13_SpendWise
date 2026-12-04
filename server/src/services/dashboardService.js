const dashboardModel = require('../models/dashboardModel');

const getDashboardData = async (userId) => {
    const [
        summary,
        recentTransactions,
        monthlyTrend
    ] = await Promise.all([
        dashboardModel.getMonthlySummary(userId),
        dashboardModel.getRecentTransactions(userId),
        dashboardModel.getMonthlyTrend(userId)
    ]);

    return {
        summary,
        recentTransactions,
        monthlyTrend
    };
};

module.exports = {
    getDashboardData
};