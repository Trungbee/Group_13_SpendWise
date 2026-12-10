const adminModel = require('../models/adminModel');

const getSystemStats = async () => {
    const [users, totalTransactions, totalCategories] = await Promise.all([
        adminModel.getUserStats(),
        adminModel.countTransactions(),
        adminModel.countCategories()
    ]);

    return {
        ...users,
        totalTransactions,
        totalCategories
    };
};

module.exports = {
    getSystemStats
};
