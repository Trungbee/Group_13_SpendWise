import { useEffect, useState } from 'react';
import {
    createSuggestedPlan,
    createSuggestedRange,
    deleteSuggestedPlan,
    deleteSuggestedRange,
    getAdminCategories,
    getAdminSuggestedBudgets,
    updateSuggestedPlan,
    updateSuggestedRange
} from '../../services/adminService';
import { formatIncomeRange, formatMoney } from '../../utils/money';
import { StatusBadge } from './adminUi';

const EMPTY_RANGE_FORM = { id: null, name: '', min_income: '0', max_income: '', is_active: true };

// ---------- Plan editor (modal) ----------

function PlanEditor({ rangeName, plan, categories, onClose, onSave }) {
    const [name, setName] = useState(plan?.name || '');
    const [description, setDescription] = useState(plan?.description || '');
    const [isActive, setIsActive] = useState(plan ? plan.is_active : true);
    const [rows, setRows] = useState(
        plan
            ? plan.items.map((item) => ({
                key: item.category_id,
                category_id: String(item.category_id),
                amount: String(item.amount)
            }))
            : [{ key: 'new-0', category_id: '', amount: '' }]
    );
    const [nextKey, setNextKey] = useState(1);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    // Active expense categories, plus any this plan already uses (even if now inactive)
    const usedByPlan = new Set((plan?.items || []).map((item) => item.category_id));
    const options = categories.filter(
        (category) => category.is_active || usedByPlan.has(category.id)
    );

    const updateRow = (key, changes) => {
        setRows((previous) =>
            previous.map((row) => (row.key === key ? { ...row, ...changes } : row))
        );
    };

    const addRow = () => {
        setRows((previous) => [
            ...previous,
            { key: `new-${nextKey}`, category_id: '', amount: '' }
        ]);
        setNextKey(nextKey + 1);
    };

    const removeRow = (key) => {
        setRows((previous) => previous.filter((row) => row.key !== key));
    };

    const total = rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');

        if (rows.some((row) => !row.category_id || !(Number(row.amount) > 0))) {
            setError('Every row needs a category and an amount above zero.');
            return;
        }

        try {
            setSaving(true);

            await onSave({
                name,
                description,
                is_active: isActive,
                items: rows.map((row) => ({
                    category_id: Number(row.category_id),
                    amount: row.amount
                }))
            });
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save the plan.');
            setSaving(false);
        }
    };

    return (
        <div className="sb-overlay">
            <form
                className="sb-dialog"
                style={{ maxWidth: 640 }}
                onSubmit={handleSubmit}
                role="dialog"
                aria-modal="true"
                aria-label={plan ? 'Edit plan' : 'Add plan'}
            >
                <h2>{plan ? 'Edit plan' : 'Add plan'}</h2>
                <p className="sb-muted">Income range: {rangeName}</p>

                {error && <div className="message error-message">{error}</div>}

                <div className="sbm-form-grid">
                    <label>
                        Plan name
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={100}
                            required
                        />
                    </label>

                    <label className="sbm-check">
                        <input
                            type="checkbox"
                            checked={isActive}
                            onChange={(e) => setIsActive(e.target.checked)}
                        />
                        Visible to users
                    </label>

                    <label className="sbm-wide">
                        Description (optional)
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            maxLength={255}
                        />
                    </label>
                </div>

                <h3 className="sbm-subtitle">Monthly amount per category</h3>

                {rows.map((row) => (
                    <div key={row.key} className="sbm-item-row">
                        <select
                            value={row.category_id}
                            onChange={(e) => updateRow(row.key, { category_id: e.target.value })}
                            aria-label="Category"
                            required
                        >
                            <option value="">Select category</option>
                            {options
                                .filter(
                                    (category) =>
                                        String(category.id) === row.category_id ||
                                        !rows.some((other) => other.category_id === String(category.id))
                                )
                                .map((category) => (
                                    <option key={category.id} value={String(category.id)}>
                                        {category.name}{category.is_active ? '' : ' (inactive)'}
                                    </option>
                                ))}
                        </select>

                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Amount"
                            value={row.amount}
                            onChange={(e) => updateRow(row.key, { amount: e.target.value })}
                            aria-label="Amount"
                            required
                        />

                        <button
                            type="button"
                            className="admin-small-button danger"
                            onClick={() => removeRow(row.key)}
                            disabled={rows.length === 1}
                            aria-label="Remove this category"
                        >
                            Remove
                        </button>
                    </div>
                ))}

                <div className="sbm-item-footer">
                    <button
                        type="button"
                        className="admin-small-button"
                        onClick={addRow}
                        disabled={rows.length >= 30}
                    >
                        + Add category
                    </button>
                    <strong>Total: {formatMoney(total)}</strong>
                </div>

                <div className="sb-dialog-actions">
                    <button type="button" className="sb-cancel-button" onClick={onClose} disabled={saving}>
                        Cancel
                    </button>
                    <button type="submit" className="sb-import-button" disabled={saving}>
                        {saving ? 'Saving...' : 'Save plan'}
                    </button>
                </div>
            </form>
        </div>
    );
}

// ---------- Page ----------

function SuggestedBudgetManagement() {
    const [ranges, setRanges] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);

    const [rangeForm, setRangeForm] = useState(null); // null = hidden
    const [planEditor, setPlanEditor] = useState(null); // { range, plan|null }

    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                setLoading(true);

                const [tree, expenseCategories] = await Promise.all([
                    getAdminSuggestedBudgets(),
                    getAdminCategories('expense')
                ]);

                if (cancelled) return;

                setRanges(tree.data);
                setCategories(expenseCategories.data);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        'Unable to load suggested budgets.'
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    const reload = () => setReloadKey((key) => key + 1);

    const showResult = (message) => {
        setError('');
        setNotice(message);
    };

    const showError = (err, fallback) => {
        setNotice('');
        setError(err.response?.data?.message || fallback);
    };

    // ----- ranges -----

    const handleSaveRange = async (event) => {
        event.preventDefault();

        const payload = {
            name: rangeForm.name,
            min_income: rangeForm.min_income,
            max_income: rangeForm.max_income,
            is_active: rangeForm.is_active
        };

        try {
            setBusy(true);

            if (rangeForm.id) {
                await updateSuggestedRange(rangeForm.id, payload);
                showResult(`Income range "${rangeForm.name}" was updated.`);
            } else {
                await createSuggestedRange(payload);
                showResult(`Income range "${rangeForm.name}" was added.`);
            }

            setRangeForm(null);
            reload();
        } catch (err) {
            showError(err, 'Unable to save the income range.');
        } finally {
            setBusy(false);
        }
    };

    const startEditRange = (range) => {
        setNotice('');
        setRangeForm({
            id: range.id,
            name: range.name,
            min_income: String(range.min_income),
            max_income: range.max_income === null ? '' : String(range.max_income),
            is_active: range.is_active
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleToggleRange = async (range) => {
        try {
            setBusy(true);

            await updateSuggestedRange(range.id, {
                name: range.name,
                min_income: range.min_income,
                max_income: range.max_income,
                is_active: !range.is_active
            });

            showResult(`"${range.name}" is now ${range.is_active ? 'hidden from' : 'visible to'} users.`);
            reload();
        } catch (err) {
            showError(err, 'Unable to change the income range.');
        } finally {
            setBusy(false);
        }
    };

    const handleDeleteRange = async (range) => {
        const confirmed = window.confirm(
            `Delete "${range.name}" and its ${range.plans.length} plan(s)? Budgets users already imported are not affected.`
        );

        if (!confirmed) return;

        try {
            setBusy(true);
            await deleteSuggestedRange(range.id);
            showResult(`"${range.name}" was deleted.`);
            reload();
        } catch (err) {
            showError(err, 'Unable to delete the income range.');
        } finally {
            setBusy(false);
        }
    };

    // ----- plans -----

    const handleSavePlan = async (payload) => {
        if (planEditor.plan) {
            await updateSuggestedPlan(planEditor.plan.id, payload);
            showResult(`Plan "${payload.name}" was updated.`);
        } else {
            await createSuggestedPlan(planEditor.range.id, payload);
            showResult(`Plan "${payload.name}" was added.`);
        }

        setPlanEditor(null);
        reload();
    };

    const handleTogglePlan = async (plan) => {
        try {
            setBusy(true);

            await updateSuggestedPlan(plan.id, {
                name: plan.name,
                description: plan.description,
                is_active: !plan.is_active,
                items: plan.items.map((item) => ({
                    category_id: item.category_id,
                    amount: String(item.amount)
                }))
            });

            showResult(`"${plan.name}" is now ${plan.is_active ? 'hidden from' : 'visible to'} users.`);
            reload();
        } catch (err) {
            showError(err, 'Unable to change the plan.');
        } finally {
            setBusy(false);
        }
    };

    const handleDeletePlan = async (plan) => {
        const confirmed = window.confirm(
            `Delete the plan "${plan.name}"? Budgets users already imported are not affected.`
        );

        if (!confirmed) return;

        try {
            setBusy(true);
            await deleteSuggestedPlan(plan.id);
            showResult(`"${plan.name}" was deleted.`);
            reload();
        } catch (err) {
            showError(err, 'Unable to delete the plan.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="admin-page">
            <div className="admin-header">
                <div>
                    <h1>Suggested Budgets</h1>
                    <p>
                        Define income ranges and the ready-made budget plans users can
                        import. Amounts are monthly. Income ranges cannot overlap, and
                        the minimum is included while the maximum is not.
                    </p>
                </div>

                {!rangeForm && (
                    <div className="admin-header-actions">
                        <button
                            type="button"
                            className="admin-button"
                            onClick={() => {
                                setNotice('');
                                setRangeForm({ ...EMPTY_RANGE_FORM });
                            }}
                        >
                            Add income range
                        </button>
                    </div>
                )}
            </div>

            {notice && <div className="message success-message">{notice}</div>}
            {error && <div className="message error-message">{error}</div>}

            {rangeForm && (
                <form className="admin-card" onSubmit={handleSaveRange}>
                    <h2>{rangeForm.id ? 'Edit income range' : 'Add income range'}</h2>

                    <div className="sbm-form-grid">
                        <label>
                            Name
                            <input
                                type="text"
                                value={rangeForm.name}
                                onChange={(e) => setRangeForm({ ...rangeForm, name: e.target.value })}
                                maxLength={100}
                                placeholder="e.g. 10 - 20 million"
                                required
                            />
                        </label>

                        <label>
                            Monthly income from (₫)
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={rangeForm.min_income}
                                onChange={(e) => setRangeForm({ ...rangeForm, min_income: e.target.value })}
                                required
                            />
                        </label>

                        <label>
                            Up to, not including (₫)
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={rangeForm.max_income}
                                onChange={(e) => setRangeForm({ ...rangeForm, max_income: e.target.value })}
                                placeholder="Leave empty for no upper limit"
                            />
                        </label>

                        <label className="sbm-check">
                            <input
                                type="checkbox"
                                checked={rangeForm.is_active}
                                onChange={(e) => setRangeForm({ ...rangeForm, is_active: e.target.checked })}
                            />
                            Visible to users
                        </label>
                    </div>

                    <div className="admin-actions" style={{ marginTop: 14 }}>
                        <button type="submit" className="admin-button" disabled={busy}>
                            {busy ? 'Saving...' : 'Save range'}
                        </button>
                        <button
                            type="button"
                            className="admin-small-button"
                            onClick={() => setRangeForm(null)}
                            disabled={busy}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {loading && ranges.length === 0 && <p className="loading-message">Loading...</p>}

            {!loading && ranges.length === 0 && !error && (
                <p className="admin-empty">
                    No income ranges yet. Add one to start creating plans.
                </p>
            )}

            {ranges.map((range) => (
                <section key={range.id} className="admin-card sbm-range">
                    <div className="sbm-range-top">
                        <div>
                            <h2>{range.name}</h2>
                            <p className="admin-muted">{formatIncomeRange(range)}</p>
                        </div>

                        <div className="admin-actions">
                            <StatusBadge
                                active={range.is_active}
                                activeLabel="Visible"
                                inactiveLabel="Hidden"
                            />
                            <button
                                type="button"
                                className="admin-small-button primary"
                                onClick={() => setPlanEditor({ range, plan: null })}
                                disabled={busy}
                            >
                                Add plan
                            </button>
                            <button
                                type="button"
                                className="admin-small-button"
                                onClick={() => startEditRange(range)}
                                disabled={busy}
                            >
                                Edit
                            </button>
                            <button
                                type="button"
                                className="admin-small-button"
                                onClick={() => handleToggleRange(range)}
                                disabled={busy}
                            >
                                {range.is_active ? 'Hide' : 'Show'}
                            </button>
                            <button
                                type="button"
                                className="admin-small-button danger"
                                onClick={() => handleDeleteRange(range)}
                                disabled={busy}
                            >
                                Delete
                            </button>
                        </div>
                    </div>

                    {range.plans.length === 0 ? (
                        <p className="admin-empty">No plans in this range yet.</p>
                    ) : (
                        range.plans.map((plan) => (
                            <div key={plan.id} className="sbm-plan">
                                <div className="sbm-plan-top">
                                    <div>
                                        <strong>{plan.name}</strong>{' '}
                                        <StatusBadge
                                            active={plan.is_active}
                                            activeLabel="Visible"
                                            inactiveLabel="Hidden"
                                        />
                                        {plan.description && (
                                            <p className="admin-muted">{plan.description}</p>
                                        )}
                                    </div>

                                    <div className="admin-actions">
                                        <button
                                            type="button"
                                            className="admin-small-button"
                                            onClick={() => setPlanEditor({ range, plan })}
                                            disabled={busy}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            className="admin-small-button"
                                            onClick={() => handleTogglePlan(plan)}
                                            disabled={busy}
                                        >
                                            {plan.is_active ? 'Hide' : 'Show'}
                                        </button>
                                        <button
                                            type="button"
                                            className="admin-small-button danger"
                                            onClick={() => handleDeletePlan(plan)}
                                            disabled={busy}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>

                                <ul className="sbm-chips">
                                    {plan.items.map((item) => (
                                        <li key={item.category_id}>
                                            {item.category_name}
                                            {!item.category_is_active && ' (inactive)'}:{' '}
                                            <strong>{formatMoney(item.amount)}</strong>
                                        </li>
                                    ))}
                                </ul>

                                <p className="admin-muted">
                                    Total per month: <strong>{formatMoney(plan.total_amount)}</strong>
                                </p>
                            </div>
                        ))
                    )}
                </section>
            ))}

            {planEditor && (
                <PlanEditor
                    rangeName={planEditor.range.name}
                    plan={planEditor.plan}
                    categories={categories}
                    onClose={() => setPlanEditor(null)}
                    onSave={handleSavePlan}
                />
            )}
        </div>
    );
}

export default SuggestedBudgetManagement;
