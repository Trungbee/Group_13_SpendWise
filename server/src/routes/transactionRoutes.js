
const express = require('express');
const router = express.Router();

const transactionController = require('../controllers/transactionController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Personal finance data is for regular users only; admins use /api/admin
router.use(authMiddleware, requireRole('user'));

router.get('/', transactionController.getAllTransactions);

router.get('/:id', transactionController.getTransactionById);

router.post('/', transactionController.createTransaction);

router.put('/:id', transactionController.updateTransaction);

router.delete('/:id', transactionController.deleteTransaction);

module.exports = router;
