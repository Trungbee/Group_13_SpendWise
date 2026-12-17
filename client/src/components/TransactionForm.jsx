import { useEffect, useState } from 'react';
import {
    createTransaction,
    updateTransaction
} from '../services/transactionService';
import { getCategories } from '../services/categoryService';
import { withCurrentCategory } from '../utils/categories';
import { toDateString } from '../utils/reportPeriods';

function TransactionForm({ transaction, onClose, onSuccess }) {
    const isEditing = Boolean(transaction);

    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        type: transaction?.type || 'expense',
        amount: transaction?.amount ?? '',
        category_id: transaction?.category_id
            ? String(transaction.category_id)
            : '',
        description: transaction?.description || '',
        transaction_date: transaction?.transaction_date
            ? String(transaction.transaction_date).slice(0, 10)
            : toDateString(new Date())
    });

    // Load categories from the database
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await getCategories();
                setCategories(
                    withCurrentCategory(response.data || [], transaction)
                );
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load categories.'
                );
            } finally {
                setLoadingCategories(false);
            }
        };

        fetchCategories();
    }, [transaction]);

    // Update form values
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
            ...(name === 'type' ? { category_id: '' } : {})
        }));
    };

    // Submit new or updated transaction
    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSubmitting(true);
            setError('');

            const transactionData = {
                ...formData,
                amount: Number(formData.amount),
                category_id: Number(formData.category_id)
            };

            if (isEditing) {
                await updateTransaction(
                    transaction.id,
                    transactionData
                );
            } else {
                await createTransaction(transactionData);
            }

            onSuccess();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to save transaction.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const filteredCategories = categories.filter(
        (category) => category.type === formData.type
    );

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <h2 style={styles.title}>
                    {isEditing ? 'Edit Transaction' : 'Add Transaction'}
                </h2>

                {error && (
                    <p style={styles.error}>{error}</p>
                )}

                {loadingCategories ? (
                    <p>Loading categories...</p>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <label style={styles.label}>
                            Transaction type
                        </label>

                        <select
                            name="type"
                            value={formData.type}
                            onChange={handleChange}
                            style={styles.input}
                            required
                        >
                            <option value="expense">Expense</option>
                            <option value="income">Income</option>
                        </select>

                        <label style={styles.label}>
                            Amount (VND)
                        </label>

                        <input
                            type="number"
                            name="amount"
                            value={formData.amount}
                            onChange={handleChange}
                            min="0.01"
                            step="0.01"
                            placeholder="Enter amount"
                            style={styles.input}
                            required
                        />

                        <label style={styles.label}>
                            Category
                        </label>

                        <select
                            name="category_id"
                            value={formData.category_id}
                            onChange={handleChange}
                            style={styles.input}
                            required
                        >
                            <option value="">Select a category</option>

                            {filteredCategories.map((category) => (
                                <option
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>

                        {filteredCategories.length === 0 && (
                            <p style={styles.hint}>
                                No categories available for this transaction type.
                            </p>
                        )}

                        <label style={styles.label}>
                            Date
                        </label>

                        <input
                            type="date"
                            name="transaction_date"
                            value={formData.transaction_date}
                            onChange={handleChange}
                            style={styles.input}
                            required
                        />

                        <label style={styles.label}>
                            Description
                        </label>

                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            maxLength="255"
                            placeholder="Enter a description (optional)"
                            style={styles.textarea}
                        />

                        <div style={styles.actions}>
                            <button
                                type="button"
                                onClick={onClose}
                                style={styles.cancelButton}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                style={styles.saveButton}
                                disabled={
                                    submitting ||
                                    loadingCategories ||
                                    filteredCategories.length === 0
                                }
                            >
                                {submitting
                                    ? 'Saving...'
                                    : isEditing
                                        ? 'Save Changes'
                                        : 'Add Transaction'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}

const styles = {
    overlay: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
        zIndex: 1000
    },
    modal: {
        backgroundColor: 'white',
        padding: '25px',
        borderRadius: '10px',
        width: '100%',
        maxWidth: '450px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxSizing: 'border-box'
    },
    title: {
        marginTop: 0,
        marginBottom: '20px'
    },
    label: {
        display: 'block',
        fontWeight: 'bold',
        marginBottom: '7px',
        marginTop: '15px'
    },
    input: {
        width: '100%',
        padding: '10px',
        border: '1px solid #ccc',
        borderRadius: '5px',
        boxSizing: 'border-box'
    },
    textarea: {
        width: '100%',
        minHeight: '75px',
        padding: '10px',
        border: '1px solid #ccc',
        borderRadius: '5px',
        boxSizing: 'border-box',
        resize: 'vertical'
    },
    hint: {
        color: '#b45309',
        fontSize: '13px'
    },
    error: {
        color: '#dc2626',
        backgroundColor: '#fee2e2',
        padding: '10px',
        borderRadius: '5px'
    },
    actions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '10px',
        marginTop: '25px'
    },
    cancelButton: {
        padding: '10px 15px',
        border: '1px solid #ccc',
        borderRadius: '5px',
        backgroundColor: 'white',
        cursor: 'pointer'
    },
    saveButton: {
        padding: '10px 15px',
        border: 'none',
        borderRadius: '5px',
        backgroundColor: '#2563eb',
        color: 'white',
        cursor: 'pointer'
    }
};

export default TransactionForm;