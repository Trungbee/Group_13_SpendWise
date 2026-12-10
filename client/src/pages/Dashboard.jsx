
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDashboardData } from '../services/dashboardService';

function Dashboard() {
    const { user } = useAuth();

    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await getDashboardData();
                setDashboardData(response.data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load dashboard data.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('vi-VN');
    };

    const formatMonth = (month) => {
        const [year, monthNumber] = month.split('-');
        return `${monthNumber}/${year}`;
    };

    return (
        <div className="dashboard-page">
            <section className="dashboard-overview">
                <h1>Hello, {user?.username}!</h1>
                <p>Your financial summary for this month.</p>

                {loading && <p>Loading dashboard data...</p>}

                {error && (
                    <p className="dashboard-error">{error}</p>
                )}

                {!loading && !error && dashboardData && (
                    <>
                        {/* Monthly Summary */}
                        <div className="summary-grid">
                            <div className="summary-card">
                                <h3>Total Income</h3>
                                <p className="income-amount">
                                    {formatCurrency(
                                        dashboardData.summary.totalIncome
                                    )}
                                </p>
                            </div>

                            <div className="summary-card">
                                <h3>Total Expenses</h3>
                                <p className="expense-amount">
                                    {formatCurrency(
                                        dashboardData.summary.totalExpenses
                                    )}
                                </p>
                            </div>

                            <div className="summary-card">
                                <h3>Current Balance</h3>
                                <p
                                    className={
                                        dashboardData.summary.currentBalance < 0
                                            ? 'expense-amount'
                                            : ''
                                    }
                                >
                                    {formatCurrency(
                                        dashboardData.summary.currentBalance
                                    )}
                                </p>
                                <span className="summary-note">
                                    This month:{' '}
                                    {dashboardData.summary.monthlyBalance >= 0 ? '+' : ''}
                                    {formatCurrency(
                                        dashboardData.summary.monthlyBalance
                                    )}
                                </span>
                            </div>
                        </div>

                        {/* Recent Transactions */}
                        <section className="dashboard-section">
                            <h2>Recent Transactions</h2>

                            {dashboardData.recentTransactions.length === 0 ? (
                                <p className="empty-message">
                                    No transactions found.
                                </p>
                            ) : (
                                <div className="recent-transactions">
                                    {dashboardData.recentTransactions.map(
                                        (transaction) => (
                                            <div
                                                className="recent-transaction"
                                                key={transaction.id}
                                            >
                                                <div className="transaction-details">
                                                    <h3>
                                                        {transaction.description ||
                                                            transaction.category_name}
                                                    </h3>

                                                    <p>
                                                        {transaction.category_name}
                                                        {' · '}
                                                        {formatDate(
                                                            transaction.transaction_date
                                                        )}
                                                    </p>
                                                </div>

                                                <span
                                                    className={
                                                        transaction.type === 'income'
                                                            ? 'transaction-income'
                                                            : 'transaction-expense'
                                                    }
                                                >
                                                    {transaction.type === 'income'
                                                        ? '+ '
                                                        : '- '}
                                                    {formatCurrency(
                                                        transaction.amount
                                                    )}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </section>

                        {/* Monthly Trend */}
                        <section className="dashboard-section">
                            <h2>Monthly Financial Trend</h2>
                            <p>Income and expenses over the last six months.</p>

                            {dashboardData.monthlyTrend.every(
                                (item) =>
                                    item.totalIncome === 0 &&
                                    item.totalExpenses === 0
                            ) ? (
                                <p className="empty-message">
                                    No financial data available yet.
                                </p>
                            ) : (
                                <div className="monthly-trend">
                                    {dashboardData.monthlyTrend.map((item) => {
                                        const maxAmount = Math.max(
                                            item.totalIncome,
                                            item.totalExpenses,
                                            1
                                        );

                                        return (
                                            <div
                                                className="trend-item"
                                                key={item.month}
                                            >
                                                <h3>
                                                    {formatMonth(item.month)}
                                                </h3>

                                                <div className="trend-bars">
                                                    <div className="trend-row">
                                                        <span>Income</span>
                                                        <div className="trend-bar-background">
                                                            <div
                                                                className="trend-bar income-bar"
                                                                style={{
                                                                    width: `${(item.totalIncome / maxAmount) * 100}%`
                                                                }}
                                                            />
                                                        </div>
                                                        <strong>
                                                            {formatCurrency(
                                                                item.totalIncome
                                                            )}
                                                        </strong>
                                                    </div>

                                                    <div className="trend-row">
                                                        <span>Expenses</span>
                                                        <div className="trend-bar-background">
                                                            <div
                                                                className="trend-bar expense-bar"
                                                                style={{
                                                                    width: `${(item.totalExpenses / maxAmount) * 100}%`
                                                                }}
                                                            />
                                                        </div>
                                                        <strong>
                                                            {formatCurrency(
                                                                item.totalExpenses
                                                            )}
                                                        </strong>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </section>
        </div>
    );
}

export default Dashboard;
