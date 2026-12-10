import { useEffect, useState } from 'react';
import {
    createCategory,
    deleteCategory,
    getAdminCategories,
    setCategoryStatus,
    updateCategory
} from '../../services/adminService';
import { StatusBadge } from './adminUi';

const TYPE_LABELS = { expense: 'Expense', income: 'Income' };

const describeUsage = (category) => {
    const parts = [];

    if (category.transaction_count > 0) {
        parts.push(`${category.transaction_count} transaction${category.transaction_count === 1 ? '' : 's'}`);
    }

    if (category.budget_count > 0) {
        parts.push(`${category.budget_count} budget${category.budget_count === 1 ? '' : 's'}`);
    }

    return parts.length > 0 ? parts.join(', ') : 'Not used';
};

const isInUse = (category) => {
    return category.transaction_count > 0 || category.budget_count > 0;
};

function CategoryManagement() {
    const [typeFilter, setTypeFilter] = useState('');
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busyId, setBusyId] = useState(null);

    // New category form
    const [newName, setNewName] = useState('');
    const [newType, setNewType] = useState('expense');
    const [creating, setCreating] = useState(false);

    // Inline rename
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');

    // Bumped to reload the list, for example after adding a category
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const fetchCategories = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await getAdminCategories(typeFilter);

                if (!cancelled) {
                    setCategories(response.data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        'Unable to load categories.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchCategories();

        return () => {
            cancelled = true;
        };
    }, [typeFilter, reloadKey]);

    const showResult = (message) => {
        setError('');
        setNotice(message);
    };

    const showError = (err, fallback) => {
        setNotice('');
        setError(err.response?.data?.message || fallback);
    };

    const handleCreate = async (event) => {
        event.preventDefault();

        try {
            setCreating(true);

            const response = await createCategory({
                name: newName,
                type: newType
            });

            setNewName('');
            showResult(`Category "${response.data.name}" was added.`);
            setReloadKey((key) => key + 1);
        } catch (err) {
            showError(err, 'Unable to add the category.');
        } finally {
            setCreating(false);
        }
    };

    const startEditing = (category) => {
        setEditingId(category.id);
        setEditName(category.name);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditName('');
    };

    // Replace one row with the server's updated copy
    const replaceCategory = (updated) => {
        setCategories((previous) =>
            previous.map((row) => (row.id === updated.id ? updated : row))
        );
    };

    const handleRename = async (category) => {
        try {
            setBusyId(category.id);

            const response = await updateCategory(category.id, {
                name: editName
            });

            replaceCategory(response.data);
            cancelEditing();
            showResult(`Category renamed to "${response.data.name}".`);
        } catch (err) {
            showError(err, 'Unable to rename the category.');
        } finally {
            setBusyId(null);
        }
    };

    const handleToggleActive = async (category) => {
        const deactivating = category.is_active;

        if (deactivating) {
            const confirmed = window.confirm(
                `Deactivate "${category.name}"? Users will no longer see it when adding transactions or budgets. Existing records keep it.`
            );

            if (!confirmed) return;
        }

        try {
            setBusyId(category.id);

            const response = await setCategoryStatus(category.id, !deactivating);

            replaceCategory(response.data);
            showResult(
                `"${category.name}" is now ${deactivating ? 'inactive' : 'active'}.`
            );
        } catch (err) {
            showError(err, 'Unable to change the category status.');
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (category) => {
        const confirmed = window.confirm(
            `Delete "${category.name}" permanently?`
        );

        if (!confirmed) return;

        try {
            setBusyId(category.id);

            await deleteCategory(category.id);

            setCategories((previous) =>
                previous.filter((row) => row.id !== category.id)
            );
            showResult(`"${category.name}" was deleted.`);
        } catch (err) {
            showError(err, 'Unable to delete the category.');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="admin-page">
            <div className="admin-header">
                <div>
                    <h1>Category Management</h1>
                    <p>
                        Maintain the income and expense categories users can choose.
                        Categories in use can be deactivated but not deleted.
                    </p>
                </div>
            </div>

            {/* Add a category */}
            <form className="admin-card admin-create-form" onSubmit={handleCreate}>
                <h2>Add a category</h2>

                <div className="admin-toolbar">
                    <input
                        type="text"
                        placeholder="Category name"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        maxLength={50}
                        required
                        aria-label="New category name"
                    />
                    <select
                        value={newType}
                        onChange={(e) => setNewType(e.target.value)}
                        aria-label="New category type"
                    >
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                    </select>
                    <button
                        type="submit"
                        className="admin-button"
                        disabled={creating}
                    >
                        {creating ? 'Adding...' : 'Add category'}
                    </button>
                </div>
            </form>

            <div className="admin-toolbar">
                <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    aria-label="Filter by type"
                >
                    <option value="">All types</option>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                </select>
            </div>

            {notice && (
                <div className="message success-message">{notice}</div>
            )}

            {error && (
                <div className="message error-message">{error}</div>
            )}

            <section className={`admin-card ${loading ? 'is-refreshing' : ''}`}>
                {!loading && categories.length === 0 ? (
                    <p className="admin-empty">No categories found.</p>
                ) : (
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Used by</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.map((category) => {
                                    const busy = busyId === category.id;
                                    const editing = editingId === category.id;
                                    const inUse = isInUse(category);

                                    return (
                                        <tr key={category.id}>
                                            <td>
                                                {editing ? (
                                                    <input
                                                        type="text"
                                                        className="admin-inline-input"
                                                        value={editName}
                                                        onChange={(e) => setEditName(e.target.value)}
                                                        maxLength={50}
                                                        aria-label={`New name for ${category.name}`}
                                                        autoFocus
                                                    />
                                                ) : (
                                                    <strong>{category.name}</strong>
                                                )}
                                            </td>
                                            <td>{TYPE_LABELS[category.type]}</td>
                                            <td>
                                                <StatusBadge
                                                    active={category.is_active}
                                                    inactiveLabel="Inactive"
                                                />
                                            </td>
                                            <td className="admin-muted">{describeUsage(category)}</td>
                                            <td>
                                                <div className="admin-actions">
                                                    {editing ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="admin-small-button primary"
                                                                onClick={() => handleRename(category)}
                                                                disabled={busy || !editName.trim()}
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="admin-small-button"
                                                                onClick={cancelEditing}
                                                                disabled={busy}
                                                            >
                                                                Cancel
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="admin-small-button"
                                                                onClick={() => startEditing(category)}
                                                                disabled={busy}
                                                            >
                                                                Rename
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="admin-small-button"
                                                                onClick={() => handleToggleActive(category)}
                                                                disabled={busy}
                                                            >
                                                                {category.is_active ? 'Deactivate' : 'Activate'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="admin-small-button danger"
                                                                onClick={() => handleDelete(category)}
                                                                disabled={busy || inUse}
                                                                title={
                                                                    inUse
                                                                        ? 'In use: deactivate it instead'
                                                                        : 'Delete this category'
                                                                }
                                                            >
                                                                Delete
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default CategoryManagement;
