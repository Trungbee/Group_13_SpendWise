import { useEffect, useState } from 'react';
import {
    getTransactions,
    deleteTransaction
} from '../services/transactionService';
import TransactionForm from '../components/TransactionForm';
import SmsImportModal from '../components/SmsImportModal';
import { getCategories } from '../services/categoryService';

function Transactions() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Filter states
    const [search, setSearch] = useState('');
    const [type, setType] = useState('');
    const [sortBy, setSortBy] = useState('date');
    const [sortOrder, setSortOrder] = useState('desc');
    const [categoryId, setCategoryId] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // All categories, loaded once; the category filter shows only those
    // matching the selected type
    const [categories, setCategories] = useState([]);
    const [reloadKey, setReloadKey] = useState(0);

    const [showImport, setShowImport] = useState(false);
    const [notice, setNotice] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);
    const [hasNextPage, setHasNextPage] = useState(false);

    // Load transactions whenever filters change
    const fetchTransactions = async () => {
        try {
            setLoading(true);
            setError('');

            const filters = {
                sortBy,
                sortOrder,
                limit: pageSize + 1,
                offset: (currentPage - 1) * pageSize
            };

            if (type) filters.type = type;
            if (search.trim()) filters.search = search.trim();
            if (categoryId) filters.categoryId = categoryId;
            if (startDate) filters.startDate = startDate;
            if (endDate) filters.endDate = endDate;

            const response = await getTransactions(filters);

            const records = response.data || [];

            setHasNextPage(records.length > pageSize);
            setTransactions(records.slice(0, pageSize));
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to load transactions.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransactions();
    }, [type, categoryId, startDate, endDate, sortBy, sortOrder, currentPage, reloadKey]);

    useEffect(() => {
        getCategories('', true)
            .then((response) => setCategories(response.data || []))
            .catch(() => setCategories([]));
    }, []);

    const visibleCategories = type
        ? categories.filter((category) => category.type === type)
        : categories;

    const handleTypeChange = (value) => {
        setType(value);

        // Drop a selected category that does not belong to the new type
        const selected = categories.find(
            (category) => String(category.id) === categoryId
        );

        if (value && selected && selected.type !== value) {
            setCategoryId('');
        }

        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSearch('');
        setType('');
        setCategoryId('');
        setStartDate('');
        setEndDate('');
        setCurrentPage(1);

        // Search is only applied on submit, so force a reload in case
        // the search box was the only active filter
        setReloadKey((key) => key + 1);
    };

    const hasActiveFilters =
        search || type || categoryId || startDate || endDate;

    // Apply search when the user submits the form
    const handleSearch = (event) => {
        event.preventDefault();

        if (currentPage !== 1) {
            setCurrentPage(1);
        } else {
            fetchTransactions();
        }
    };

    // Delete a transaction
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this transaction?'
        );

        if (!confirmed) return;

        try {
            await deleteTransaction(id);

            setTransactions((previous) =>
                previous.filter((transaction) => transaction.id !== id)
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to delete transaction.'
            );
        }
    };

    // Format amount as Vietnamese Dong
    const formatAmount = (amount) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(Number(amount));
    };

    // Format transaction date
    const formatDate = (date) => {
        if (!date) return '';

        const dateString =
            typeof date === 'string'
                ? date.slice(0, 10)
                : date.toISOString().slice(0, 10);

        const [year, month, day] = dateString.split('-');

        return `${day}/${month}/${year}`;
    };

    const handleAdd = () => {
        setEditingTransaction(null);
        setShowForm(true);
    };

    const handleEdit = (transaction) => {
        setEditingTransaction(transaction);
        setShowForm(true);
    };

    const handleFormSuccess = async () => {
        setShowForm(false);
        setEditingTransaction(null);
        await fetchTransactions();
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        style={styles.button}
                        onClick={handleAdd}
                    >
                        + Add Transaction
                    </button>

                    <button
                        style={styles.button}
                        onClick={() => setShowImport(true)}
                    >
                        Import from SMS
                    </button>

                    <button
                        style={styles.button}
                        onClick={fetchTransactions}
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {/* Search and filters */}
            <form onSubmit={handleSearch} style={styles.filters}>
                <input
                    type="text"
                    placeholder="Search description or category..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={styles.input}
                />

                <button type="submit" style={styles.button}>
                    Search
                </button>

                <select
                    value={type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    style={styles.input}
                >
                    <option value="">All types</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                </select>

                <select
                    value={categoryId}
                    onChange={(e) => {
                        setCategoryId(e.target.value);
                        setCurrentPage(1);
                    }}
                    style={styles.input}
                    aria-label="Filter by category"
                >
                    <option value="">All categories</option>
                    {visibleCategories.map((category) => (
                        <option key={category.id} value={String(category.id)}>
                            {category.name}
                            {!type ? ` (${category.type})` : ''}
                            {category.is_active === false ? ' – inactive' : ''}
                        </option>
                    ))}
                </select>

                <label style={styles.dateLabel}>
                    From
                    <input
                        type="date"
                        value={startDate}
                        max={endDate || undefined}
                        onChange={(e) => {
                            setStartDate(e.target.value);
                            setCurrentPage(1);
                        }}
                        style={styles.input}
                    />
                </label>

                <label style={styles.dateLabel}>
                    To
                    <input
                        type="date"
                        value={endDate}
                        min={startDate || undefined}
                        onChange={(e) => {
                            setEndDate(e.target.value);
                            setCurrentPage(1);
                        }}
                        style={styles.input}
                    />
                </label>

                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={styles.input}
                >
                    <option value="date">Sort by date</option>
                    <option value="amount">Sort by amount</option>
                </select>

                <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    style={styles.input}
                >
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                </select>

                {hasActiveFilters && (
                    <button
                        type="button"
                        style={{ ...styles.button, backgroundColor: '#64748b' }}
                        onClick={handleClearFilters}
                    >
                        Clear filters
                    </button>
                )}
            </form>

            {/* Error message */}
            {error && (
                <p style={styles.error}>{error}</p>
            )}

            {/* Result of an SMS import */}
            {notice && (
                <p style={styles.notice} role="status">
                    {notice}{' '}
                    <button
                        type="button"
                        onClick={() => setNotice('')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', color: 'inherit' }}
                    >
                        Dismiss
                    </button>
                </p>
            )}

            {/* Transaction table */}
            <div style={styles.tableContainer}>
                {loading ? (
                    <p style={styles.message}>
                        Loading transactions...
                    </p>
                ) : transactions.length === 0 ? (
                    <p style={styles.message}>
                        No transactions found.
                    </p>
                ) : (
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>Date</th>
                                <th style={styles.th}>Description</th>
                                <th style={styles.th}>Category</th>
                                <th style={styles.th}>Type</th>
                                <th style={styles.th}>Amount</th>
                                <th style={styles.th}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {transactions.map((transaction) => (
                                <tr key={transaction.id}>
                                    <td style={styles.td}>
                                        {formatDate(transaction.transaction_date)}
                                    </td>

                                    <td style={styles.td}>
                                        {transaction.description || '-'}
                                    </td>

                                    <td style={styles.td}>
                                        {transaction.category_name}
                                    </td>

                                    <td style={styles.td}>
                                        <span
                                            style={{
                                                ...styles.type,
                                                color:
                                                    transaction.type === 'income'
                                                        ? 'green'
                                                        : '#dc2626'
                                            }}
                                        >
                                            {transaction.type}
                                        </span>
                                    </td>

                                    <td style={styles.td}>
                                        {formatAmount(transaction.amount)}
                                    </td>

                                    <td style={styles.td}>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                style={{
                                                    ...styles.button,
                                                    backgroundColor: '#16a34a'
                                                }}
                                                onClick={() => handleEdit(transaction)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                style={styles.deleteButton}
                                                onClick={() => handleDelete(transaction.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '20px'
            }}>
                <p style={styles.count}>
                    Showing {transactions.length} transactions on page {currentPage}
                </p>

                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        style={{
                            ...styles.button,
                            backgroundColor: currentPage === 1 ? '#9ca3af' : '#2563eb'
                        }}
                        disabled={currentPage === 1 || loading}
                        onClick={() => setCurrentPage((page) => page - 1)}
                    >
                        Previous
                    </button>

                    <button
                        style={{
                            ...styles.button,
                            backgroundColor: !hasNextPage ? '#9ca3af' : '#2563eb'
                        }}
                        disabled={!hasNextPage || loading}
                        onClick={() => setCurrentPage((page) => page + 1)}
                    >
                        Next
                    </button>
                </div>
            </div>

            {showImport && (
                <SmsImportModal
                    onClose={() => setShowImport(false)}
                    onSuccess={async (message) => {
                        setShowImport(false);
                        setNotice(message);
                        await fetchTransactions();
                    }}
                />
            )}

            {showForm && (
                <TransactionForm
                    transaction={editingTransaction}
                    onClose={() => {
                        setShowForm(false);
                        setEditingTransaction(null);
                    }}
                    onSuccess={handleFormSuccess}
                />
            )}
        </div>
    );
}

const styles = {
    container: {
        padding: '30px',
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'Arial, sans-serif'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '25px'
    },
    title: {
        margin: 0,
        fontSize: '28px'
    },
    subtitle: {
        color: '#666',
        marginTop: '8px'
    },
    filters: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '20px'
    },
    input: {
        padding: '10px',
        border: '1px solid #ccc',
        borderRadius: '5px',
        minWidth: '150px'
    },
    dateLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        color: '#475569',
        fontSize: '14px'
    },
    button: {
        padding: '10px 18px',
        backgroundColor: '#2563eb',
        color: 'white',
        border: 'none',
        borderRadius: '5px',
        cursor: 'pointer'
    },
    tableContainer: {
        overflowX: 'auto',
        backgroundColor: 'white',
        border: '1px solid #ddd',
        borderRadius: '8px'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        textAlign: 'left'
    },
    th: {
        padding: '15px',
        backgroundColor: '#f3f4f6',
        borderBottom: '1px solid #ddd'
    },
    td: {
        padding: '15px',
        borderBottom: '1px solid #eee'
    },
    type: {
        fontWeight: 'bold',
        textTransform: 'capitalize'
    },
    deleteButton: {
        padding: '7px 12px',
        backgroundColor: '#dc2626',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    error: {
        color: '#dc2626',
        marginBottom: '15px'
    },
    notice: {
        color: '#15803d',
        backgroundColor: '#dcfce7',
        padding: '10px 14px',
        borderRadius: '6px',
        marginBottom: '15px'
    },
    message: {
        padding: '25px',
        textAlign: 'center',
        color: '#666'
    },
    count: {
        marginTop: '15px',
        color: '#666',
        fontSize: '14px'
    }
};

export default Transactions;