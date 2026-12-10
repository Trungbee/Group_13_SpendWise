const categoryService = require('../services/categoryService');
const { sendError } = require('../utils/httpError');

const getAllCategories = async (req, res) => {
    try {
        const categories = await categoryService.getAllCategories(
            req.query.type,
            req.query.includeInactive
        );

        return res.status(200).json({
            message: 'Categories retrieved successfully.',
            data: categories
        });
    } catch (error) {
        return sendError(res, error, 'Category API');
    }
};

module.exports = {
    getAllCategories
};