
import { useEffect, useState } from 'react';

import { getCategories } from '../services/categoryService';
import { getYearOptions } from '../utils/years';
import { withCurrentCategory } from '../utils/categories';
import {
    createBudget,
    updateBudget
} from '../services/budgetService';

function BudgetForm({ budget, onClose, onSaved }) {
    const currentDate = new Date();

    const [categories, setCategories] = useState([]);
    const [formData, setFormData] = useState({
        category_id: '',
        amount: '',
        budget_month: budget?.budget_month || currentDate.getMonth() + 1,
        budget_year: budget?.budget_year || currentDate.getFullYear()
    });

    const [loading, setLoading] = useState(false);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [error, setError] = useState('');

    const isEditing = Boolean(budget);

    useEffect(() => {
        const loadCategories = async () => {
            try {
                const response = await getCategories('expense');
                setCategories(
                    withCurrentCategory(response.data || [], budget, 'expense')
                );
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load expense categories.'
                );
            } finally {
                setLoadingCategories(false);
            }
        };

        loadCategories();
    }, [budget]);

    useEffect(() => {
        if (budget) {
            setFormData({
                category_id: String(budget.category_id),
                amount: String(budget.amount),
                budget_month: budget.budget_month,
                budget_year: budget.budget_year
            });
        }
    }, [budget]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const amount = Number(formData.amount);

        if (!formData.category_id) {
            setError('Please select an expense category.');
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            setError('Budget amount must be greater than zero.');
            return;
        }

        if (!/^\d+(\.\d{1,2})?$/.test(formData.amount)) {
            setError('Budget amount can have a maximum of two decimal places.');
            return;
        }

        const budgetData = {
            category_id: Number(formData.category_id),
            amount,
            budget_month: Number(formData.budget_month),
            budget_year: Number(formData.budget_year)
        };

        try {
            setLoading(true);

            if (isEditing) {
                await updateBudget(budget.id, budgetData);
            } else {
                await createBudget(budgetData);
            }

            onSaved();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to save budget.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="budget-modal-overlay" onClick={onClose}>
            <div
                className="budget-modal"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="budget-modal-header">
                    <div>
                        <h2>{isEditing ? 'Edit Budget' : 'Create Budget'}</h2>
                        <p>
                            Set a monthly spending limit for an expense category.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="budget-modal-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </div>

                {error && (
                    <div className="budget-error">
                        {error}
                    </div>
                )}

                {loadingCategories ? (
                    <p className="budget-message">
                        Loading categories...
                    </p>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div className="budget-form-group">
                            <label htmlFor="category_id">
                                Expense Category
                            </label>

                            <select
                                id="category_id"
                                name="category_id"
                                value={formData.category_id}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select a category</option>

                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="budget-form-group">
                            <label htmlFor="amount">
                                Monthly Budget Amount (VND)
                            </label>

                            <input
                                id="amount"
                                name="amount"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="e.g. 3000000"
                                value={formData.amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="budget-form-row">
                            <div className="budget-form-group">
                                <label htmlFor="budget_month">
                                    Month
                                </label>

                                <select
                                    id="budget_month"
                                    name="budget_month"
                                    value={formData.budget_month}
                                    onChange={handleChange}
                                    required
                                >
                                    {Array.from(
                                        { length: 12 },
                                        (_, index) => index + 1
                                    ).map((month) => (
                                        <option key={month} value={month}>
                                            {new Date(
                                                2026,
                                                month - 1
                                            ).toLocaleString('en-US', {
                                                month: 'long'
                                            })}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="budget-form-group">
                                <label htmlFor="budget_year">
                                    Year
                                </label>

                                <select
                                    id="budget_year"
                                    name="budget_year"
                                    value={formData.budget_year}
                                    onChange={handleChange}
                                    required
                                >
                                    {getYearOptions(formData.budget_year).map((year) => (
                                        <option key={year} value={year}>
                                            {year}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="budget-form-actions">
                            <button
                                type="button"
                                className="budget-cancel-btn"
                                onClick={onClose}
                                disabled={loading}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="budget-save-btn"
                                disabled={loading || categories.length === 0}
                            >
                                {loading
                                    ? 'Saving...'
                                    : isEditing
                                        ? 'Update Budget'
                                        : 'Create Budget'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}

export default BudgetForm;
