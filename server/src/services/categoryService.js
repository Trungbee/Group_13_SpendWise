const categoryModel = require('../models/categoryModel');

const getAllCategories = async (type) => {
    if (type && !['income', 'expense'].includes(type)) {
        throw new Error('Category type must be income or expense.');
    }

    return await categoryModel.findAll(type || null);
};

module.exports = {
    getAllCategories
};