const transactionModel = require('../models/transactionModel');
const { notFound } = require('../utils/httpError');
const { isValidDate } = require('../utils/dates');

// Check that an ID is a positive integer
const validateId = (id, fieldName = 'ID') => {
    const number = Number(id);

    if (!Number.isInteger(number) || number <= 0) {
        throw new Error(`${fieldName} must be a valid positive integer.`);
    }

    return number;
};

// Validate YYYY-MM-DD and ensure it is a real calendar date
const validateDate = isValidDate;

// Validate transaction data sent by the client
const validateTransaction = (data) => {
    if (!data || typeof data !== 'object') {
        throw new Error('Transaction data is required.');
    }

    const { type, amount, category_id, transaction_date, description } = data;

    if (!['income', 'expense'].includes(type)) {
        throw new Error('Transaction type must be income or expense.');
    }

    if (
        amount === undefined ||
        amount === null ||
        amount === '' ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0
    ) {
        throw new Error('Amount must be a number greater than zero.');
    }

    if (
        Math.abs(Number(amount) * 100 -
        Math.round(Number(amount) * 100)) > 0.000001
    ) {
        throw new Error('Amount can have a maximum of 2 decimal places.');
    }

    const categoryId = Number(category_id);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        throw new Error('A valid category is required.');
    }

    if (!validateDate(transaction_date)) {
        throw new Error('Please provide a valid transaction date in YYYY-MM-DD format.');
    }

    if (
        description !== undefined &&
        description !== null &&
        (typeof description !== 'string' || description.length > 255)
    ) {
        throw new Error('Description must be a string of no more than 255 characters.');
    }
};

// Check that the category exists, matches income/expense and is active.
// keptCategoryId: when editing, the transaction's current category may stay
// even if an admin has since deactivated it.
const validateCategory = async (categoryId, type, keptCategoryId = null) => {
    const category = await transactionModel.findCategoryByIdAndType(
        categoryId,
        type
    );

    if (!category) {
        throw new Error('Category does not exist or does not match the transaction type.');
    }

    if (!category.is_active && categoryId !== keptCategoryId) {
        throw new Error('This category is no longer available. Please choose another one.');
    }
};

// Convert and validate query parameters for listing transactions
const prepareFilters = (query = {}) => {
    const filters = {};

    if (query.type) {
        if (!['income', 'expense'].includes(query.type)) {
            throw new Error('Filter type must be income or expense.');
        }
        filters.type = query.type;
    }

    if (query.categoryId !== undefined && query.categoryId !== '') {
        filters.categoryId = validateId(query.categoryId, 'Category ID');
    }

    if (query.startDate) {
        if (!validateDate(query.startDate)) {
            throw new Error('Start date must use a valid YYYY-MM-DD date.');
        }
        filters.startDate = query.startDate;
    }

    if (query.endDate) {
        if (!validateDate(query.endDate)) {
            throw new Error('End date must use a valid YYYY-MM-DD date.');
        }
        filters.endDate = query.endDate;
    }

    if (
        filters.startDate &&
        filters.endDate &&
        filters.startDate > filters.endDate
    ) {
        throw new Error('Start date cannot be later than end date.');
    }

    if (query.search) {
        filters.search = String(query.search).trim().slice(0, 100);
    }

    if (query.sortBy && !['date', 'amount'].includes(query.sortBy)) {
        throw new Error('Sort field must be date or amount.');
    }

    if (query.sortOrder && !['asc', 'desc'].includes(query.sortOrder.toLowerCase())) {
        throw new Error('Sort order must be asc or desc.');
    }

    filters.sortBy = query.sortBy || 'date';
    filters.sortOrder = query.sortOrder ? query.sortOrder.toLowerCase() : 'desc';

    const requestedLimit = query.limit === undefined ? 20 : Number(query.limit);
    const requestedOffset = query.offset === undefined ? 0 : Number(query.offset);

    if (!Number.isInteger(requestedLimit) || requestedLimit <= 0) {
        throw new Error('Limit must be a positive integer.');
    }

    if (!Number.isInteger(requestedOffset) || requestedOffset < 0) {
        throw new Error('Offset must be a non-negative integer.');
    }

    filters.limit = Math.min(requestedLimit, 100);
    filters.offset = requestedOffset;

    return filters;
};

// GET all transactions for the logged-in user
const getAllTransactions = async (userId, query = {}) => {
    const validUserId = validateId(userId, 'User ID');
    const filters = prepareFilters(query);

    return await transactionModel.findAllByUser(validUserId, filters);
};

// GET one transaction belonging to the logged-in user
const getTransactionById = async (transactionId, userId) => {
    const validTransactionId = validateId(transactionId, 'Transaction ID');
    const validUserId = validateId(userId, 'User ID');

    const transaction = await transactionModel.findByIdAndUser(
        validTransactionId,
        validUserId
    );

    if (!transaction) {
        throw notFound('Transaction not found.');
    }

    return transaction;
};

// POST a new transaction
const createTransaction = async (userId, data) => {
    const validUserId = validateId(userId, 'User ID');

    validateTransaction(data);

    const categoryId = Number(data.category_id);
    await validateCategory(categoryId, data.type);

    const transaction = {
        userId: validUserId,
        categoryId,
        type: data.type,
        amount: Number(data.amount),
        description: data.description?.trim() || null,
        transactionDate: data.transaction_date
    };

    return await transactionModel.create(transaction);
};

// PUT: replace all editable fields of an existing transaction
const updateTransaction = async (transactionId, userId, data) => {
    const validTransactionId = validateId(transactionId, 'Transaction ID');
    const validUserId = validateId(userId, 'User ID');

    validateTransaction(data);

    const existingTransaction = await transactionModel.findByIdAndUser(
        validTransactionId,
        validUserId
    );

    if (!existingTransaction) {
        throw notFound('Transaction not found.');
    }

    const categoryId = Number(data.category_id);
    await validateCategory(
        categoryId,
        data.type,
        existingTransaction.category_id
    );

    const transaction = {
        categoryId,
        type: data.type,
        amount: Number(data.amount),
        description: data.description?.trim() || null,
        transactionDate: data.transaction_date
    };

    return await transactionModel.update(
        validTransactionId,
        validUserId,
        transaction
    );
};

// DELETE a transaction belonging to the logged-in user
const deleteTransaction = async (transactionId, userId) => {
    const validTransactionId = validateId(transactionId, 'Transaction ID');
    const validUserId = validateId(userId, 'User ID');

    const existingTransaction = await transactionModel.findByIdAndUser(
        validTransactionId,
        validUserId
    );

    if (!existingTransaction) {
        throw notFound('Transaction not found.');
    }

    return await transactionModel.remove(
        validTransactionId,
        validUserId
    );
};

module.exports = {
    getAllTransactions,
    getTransactionById,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    // Reused by the SMS import so imported rows follow the same rules
    validateTransaction,
    validateCategory
};