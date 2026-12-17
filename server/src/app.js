const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const suggestedBudgetRoutes = require('./routes/suggestedBudgetRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes = require('./routes/userRoutes');
const reportRoutes = require('./routes/reportRoutes');
const chatRoutes = require('./routes/chatRoutes');

const app = express();

// Middleware
app.use(cors());
// Screenshots are sent as base64, so this route needs a larger body limit.
// It must come before the default parser below.
app.use('/api/transactions/import/scan', express.json({ limit: '15mb' }));
app.use(express.json());

// Main route
app.get('/', (req, res) => {
    res.json({
        message: 'Welcome to the SpendWise API!'
    });
});

// Database health check
app.get('/api/health', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT VERSION() AS version'
        );

        res.status(200).json({
            status: 'success',
            message: 'SpendWise API and database are connected!',
            databaseVersion: rows[0].version
       });

    } catch (error) {
        console.error('Database connection error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Database connection failed.'
        });
    }
});

// Authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/suggested-budgets', suggestedBudgetRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chat', chatRoutes);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`SpendWise server running on port ${PORT}`);
});