const categoryService = require('../services/categoryService');

const getAllCategories = async (req, res) => {
    try {
        const categories = await categoryService.getAllCategories(
            req.query.type
        );

        return res.status(200).json({
            message: 'Categories retrieved successfully.',
            data: categories
        });
    } catch (error) {
        console.error('Category API error:', error);

        return res.status(400).json({
            message: error.message || 'Unable to retrieve categories.'
        });
    }
};

module.exports = {
    getAllCategories
};