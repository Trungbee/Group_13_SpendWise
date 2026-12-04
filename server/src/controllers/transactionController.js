const transactionService = require('../services/transactionService');

// Handle errors consistently
const handleError = (res, error) => {
    console.error('Transaction API error:', error);

    // Database or unexpected server errors
    if (error.code) {
        return res.status(500).json({
            message: 'An internal server error occurred.'
        });
    }

    // Transaction does not exist or does not belong to this user
    if (error.message === 'Transaction not found.') {
        return res.status(404).json({
            message: error.message
        });
    }

    // Validation errors
    return res.status(400).json({
        message: error.message || 'Invalid request.'
    });
};

// GET /api/transactions
const getAllTransactions = async (req, res) => {
    try {
        const transactions = await transactionService.getAllTransactions(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            message: 'Transactions retrieved successfully.',
            data: transactions
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// GET /api/transactions/:id
const getTransactionById = async (req, res) => {
    try {
        const transaction = await transactionService.getTransactionById(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            message: 'Transaction retrieved successfully.',
            data: transaction
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// POST /api/transactions
const createTransaction = async (req, res) => {
    try {
        const transactionId = await transactionService.createTransaction(
            req.user.id,
            req.body
        );

        // Retrieve the newly created transaction
        const transaction = await transactionService.getTransactionById(
            transactionId,
            req.user.id
        );

        return res.status(201).json({
            message: 'Transaction created successfully.',
            data: transaction
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// PUT /api/transactions/:id
const updateTransaction = async (req, res) => {
    try {
        await transactionService.updateTransaction(
            req.params.id,
            req.user.id,
            req.body
        );

        const transaction = await transactionService.getTransactionById(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            message: 'Transaction updated successfully.',
            data: transaction
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// DELETE /api/transactions/:id
const deleteTransaction = async (req, res) => {
    try {
        await transactionService.deleteTransaction(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            message: 'Transaction deleted successfully.'
        });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    getAllTransactions,
    getTransactionById,
    createTransaction,
    updateTransaction,
    deleteTransaction
};  