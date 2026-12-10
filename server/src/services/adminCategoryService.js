const categoryModel = require('../models/adminCategoryModel');
const { notFound, conflict } = require('../utils/httpError');

const CATEGORY_TYPES = ['income', 'expense'];

const validateId = (id) => {
    const value = Number(id);

    if (!Number.isInteger(value) || value <= 0) {
        throw new Error('Category ID must be a valid positive integer.');
    }

    return value;
};

// Name: 1-50 characters (the column size), surrounding spaces removed
const validateName = (name) => {
    if (typeof name !== 'string' || !name.trim()) {
        throw new Error('Category name is required.');
    }

    const value = name.trim().replace(/\s+/g, ' ');

    if (value.length > 50) {
        throw new Error('Category name can have at most 50 characters.');
    }

    return value;
};

const validateType = (type) => {
    if (!CATEGORY_TYPES.includes(type)) {
        throw new Error('Category type must be income or expense.');
    }

    return type;
};

const isInUse = (category) => {
    return category.transaction_count > 0 || category.budget_count > 0;
};

const getExisting = async (categoryId) => {
    const category = await categoryModel.findById(validateId(categoryId));

    if (!category) {
        throw notFound('Category not found.');
    }

    return category;
};

const ensureUniqueName = async (name, type, excludeId = 0) => {
    if (await categoryModel.findOtherByNameAndType(name, type, excludeId)) {
        throw conflict(`An ${type} category named "${name}" already exists.`);
    }
};

// Run a write and turn a duplicate-key race into a 409
const writeUnique = async (write) => {
    try {
        return await write();
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw conflict('A category with this name and type already exists.');
        }

        throw error;
    }
};

const listCategories = async (query = {}) => {
    const type = query.type ? validateType(query.type) : null;

    return await categoryModel.findAll(type);
};

const createCategory = async (data = {}) => {
    const name = validateName(data.name);
    const type = validateType(data.type);

    await ensureUniqueName(name, type);

    const categoryId = await writeUnique(() =>
        categoryModel.create({ name, type })
    );

    return await categoryModel.findById(categoryId);
};

// Rename a category, or change its type while nothing uses it yet
const updateCategory = async (categoryId, data = {}) => {
    const category = await getExisting(categoryId);

    const name = validateName(data.name);
    const type = data.type === undefined ? category.type : validateType(data.type);

    // Transactions and budgets must match their category's type
    if (type !== category.type && isInUse(category)) {
        throw conflict(
            'This category is already used by transactions or budgets, so its type cannot change.'
        );
    }

    await ensureUniqueName(name, type, category.id);

    await writeUnique(() =>
        categoryModel.update(category.id, { name, type })
    );

    return await categoryModel.findById(category.id);
};

const setCategoryStatus = async (categoryId, data = {}) => {
    const category = await getExisting(categoryId);

    if (typeof data.isActive !== 'boolean') {
        throw new Error('isActive must be true or false.');
    }

    await categoryModel.setActive(category.id, data.isActive);

    return await categoryModel.findById(category.id);
};

// Only unused categories can be deleted; used ones are deactivated instead
const deleteCategory = async (categoryId) => {
    const category = await getExisting(categoryId);

    if (isInUse(category)) {
        throw conflict(
            'This category is used by transactions or budgets. Deactivate it instead.'
        );
    }

    await categoryModel.remove(category.id);
};

module.exports = {
    listCategories,
    createCategory,
    updateCategory,
    setCategoryStatus,
    deleteCategory
};
