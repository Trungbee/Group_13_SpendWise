
import { useEffect, useState } from 'react';
import { getBudgets, deleteBudget } from '../services/budgetService';
import BudgetForm from '../components/BudgetForm';
import { getYearOptions } from '../utils/years';

const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
};

const getMonthName = (month) => {
    return new Date(2026, month - 1).toLocaleString('en-US', {
        month: 'long'
    });
};

// Badge and progress bar style for each status returned by the API
const BUDGET_STATUS_DISPLAY = {
    within_limit: { label: 'On Track', badgeClass: 'normal', barClass: '' },
    warning: { label: 'Near Limit', badgeClass: 'warning', barClass: 'near-limit' },
    exceeded: { label: 'Exceeded', badgeClass: 'exceeded', barClass: 'over-budget' }
};

function Budget() {
    const currentDate = new Date();

    const [budgets, setBudgets] = useState([]);
    const [month, setMonth] = useState(currentDate.getMonth() + 1);
    const [year, setYear] = useState(currentDate.getFullYear());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingBudget, setEditingBudget] = useState(null);

    const yearOptions = getYearOptions(year);

    const loadBudgets = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getBudgets({ month, year });
            setBudgets(response.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to load budgets.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBudgets();
    }, [month, year]);

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this budget?'
        );

        if (!confirmed) return;

        try {
            await deleteBudget(id);
            loadBudgets();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to delete budget.'
            );
        }
    };

    const openCreateForm = () => {
        setEditingBudget(null);
        setShowForm(true);
    };

    const openEditForm = (budget) => {
        setEditingBudget(budget);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingBudget(null);
    };

    const handleSaved = async () => {
        closeForm();
        await loadBudgets();
    };

    return (
        <div className="budget-page">
            <div className="budget-container">

                <div className="budget-header">
                    <div>
                        <h1>My Budgets</h1>
                        <p>Track and manage your monthly spending limits.</p>
                    </div>

                    <button className="add-budget-btn" onClick={openCreateForm}>
                        + Add Budget
                    </button>
                </div>

                <div className="budget-filter">
                    <div>
                        <label>Month</label>
                        <select
                            value={month}
                            onChange={(e) => setMonth(Number(e.target.value))}
                        >
                            {Array.from({ length: 12 }, (_, index) => (
                                <option key={index + 1} value={index + 1}>
                                    {getMonthName(index + 1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label>Year</label>
                        <select
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                        >
                            {yearOptions.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {error && (
                    <div className="budget-error">
                        {error}
                    </div>
                )}

                {loading ? (
                    <p className="budget-message">Loading budgets...</p>
                ) : budgets.length === 0 ? (
                    <div className="budget-empty">
                        <h3>No budgets found</h3>
                        <p>
                            You haven't created any budgets for this month yet.
                        </p>
                    </div>
                ) : (
                    <div className="budget-grid">
                        {budgets.map((budget) => {
                            const progress = Math.min(
                                budget.usage_percentage,
                                100
                            );

                            const statusDisplay =
                                BUDGET_STATUS_DISPLAY[budget.status] ||
                                BUDGET_STATUS_DISPLAY.within_limit;

                            return (
                                <div className="budget-card" key={budget.id}>
                                    <div className="budget-card-header">
                                        <div>
                                            <h3>{budget.category_name}</h3>
                                            <span>
                                                {getMonthName(budget.budget_month)}{' '}
                                                {budget.budget_year}
                                            </span>
                                        </div>

                                        <span
                                            className={`budget-status ${statusDisplay.badgeClass}`}
                                        >
                                            {statusDisplay.label}
                                        </span>
                                    </div>

                                    <div className="budget-amount">
                                        <strong>
                                            {formatCurrency(budget.spent_amount)}
                                        </strong>
                                        <span>
                                            of {formatCurrency(budget.amount)}
                                        </span>
                                    </div>

                                    <div className="budget-progress-track">
                                        <div
                                            className={`budget-progress-fill ${statusDisplay.barClass}`}
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>

                                    <div className="budget-progress-info">
                                        <span>
                                            {budget.usage_percentage}% used
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                budget.remaining_amount
                                            )}{' '}
                                            remaining
                                        </span>
                                    </div>

                                    <div className="budget-card-actions">
                                        <button
                                            className="edit-budget-btn"
                                            onClick={() => openEditForm(budget)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            className="delete-budget-btn"
                                            onClick={() =>
                                                handleDelete(budget.id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                {showForm && (
                    <BudgetForm
                        budget={editingBudget}
                        onClose={closeForm}
                        onSaved={handleSaved}
                    />
                )}
            </div>
        </div>
        
    );
}

export default Budget;
