const categoryModel = require('../models/categoryModel');

// type: optional 'income' or 'expense'
// includeInactive: 'true' to also return deactivated categories
const getAllCategories = async (type, includeInactive) => {
    if (type && !['income', 'expense'].includes(type)) {
        throw new Error('Category type must be income or expense.');
    }

    return await categoryModel.findAll(
        type || null,
        includeInactive === 'true'
    );
};

module.exports = {
    getAllCategories
};
