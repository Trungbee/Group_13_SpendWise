import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSuggestedBudgets, importSuggestedPlan } from '../services/suggestedBudgetService';
import { getYearOptions } from '../utils/years';
import { formatIncomeRange, formatMoney } from '../utils/money';

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

function SuggestedBudgets() {
    const [ranges, setRanges] = useState([]);
    const [selectedRangeId, setSelectedRangeId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // The plan the user is importing, and the choices in the import dialog
    const [importing, setImporting] = useState(null);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [mode, setMode] = useState('skip');
    const [saving, setSaving] = useState(false);
    const [dialogError, setDialogError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const response = await getSuggestedBudgets();

                if (cancelled) return;

                setRanges(response.data);
                setSelectedRangeId(response.data[0]?.id ?? null);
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
    }, []);

    const selectedRange = ranges.find((range) => range.id === selectedRangeId);

    const openImport = (plan) => {
        setImporting(plan);
        setMode('skip');
        setDialogError('');
    };

    const handleImport = async () => {
        try {
            setSaving(true);
            setDialogError('');

            const response = await importSuggestedPlan(importing.id, { month, year, mode });
            const { created, updated, skipped, plan_name } = response.data;

            const parts = [];
            if (created > 0) parts.push(`${created} added`);
            if (updated > 0) parts.push(`${updated} updated`);
            if (skipped > 0) parts.push(`${skipped} kept (you already had a budget)`);

            setNotice(
                `"${plan_name}" imported for ${MONTHS[month - 1]} ${year}: ${parts.join(', ')}.`
            );
            setImporting(null);
        } catch (err) {
            setDialogError(
                err.response?.data?.message ||
                'Unable to import this plan. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="sb-page">
            <div className="sb-header">
                <h1>Suggested Budgets</h1>
                <p>
                    Pick the income range that matches your monthly income, then import
                    a ready-made plan into your budgets. You can edit the amounts
                    afterwards on the Budgets page.
                </p>
            </div>

            {notice && (
                <div className="message success-message" role="status">
                    {notice}{' '}
                    <Link to="/budgets">View my budgets</Link>
                </div>
            )}

            {error && <div className="message error-message">{error}</div>}

            {loading && <p className="loading-message">Loading...</p>}

            {!loading && !error && ranges.length === 0 && (
                <p className="sb-empty">
                    No suggested budgets are available yet. Please check back later.
                </p>
            )}

            {ranges.length > 0 && (
                <>
                    <div className="sb-ranges" role="tablist" aria-label="Monthly income range">
                        {ranges.map((range) => (
                            <button
                                key={range.id}
                                type="button"
                                role="tab"
                                aria-selected={range.id === selectedRangeId}
                                className={`sb-range ${range.id === selectedRangeId ? 'is-selected' : ''}`}
                                onClick={() => setSelectedRangeId(range.id)}
                            >
                                <strong>{range.name}</strong>
                                <span>{formatIncomeRange(range)}</span>
                            </button>
                        ))}
                    </div>

                    <div className="sb-plans">
                        {selectedRange?.plans.map((plan) => (
                            <section key={plan.id} className="sb-plan">
                                <div className="sb-plan-top">
                                    <div>
                                        <h2>{plan.name}</h2>
                                        {plan.description && <p>{plan.description}</p>}
                                    </div>
                                    <div className="sb-plan-total">
                                        <span>Total per month</span>
                                        <strong>{formatMoney(plan.total_amount)}</strong>
                                    </div>
                                </div>

                                <ul className="sb-items">
                                    {plan.items.map((item) => (
                                        <li key={item.category_id}>
                                            <span>{item.category_name}</span>
                                            <strong>{formatMoney(item.amount)}</strong>
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    type="button"
                                    className="sb-import-button"
                                    onClick={() => openImport(plan)}
                                >
                                    Import to my budgets
                                </button>
                            </section>
                        ))}
                    </div>
                </>
            )}

            {importing && (
                <div className="sb-overlay">
                    <div className="sb-dialog" role="dialog" aria-modal="true" aria-label="Import plan">
                        <h2>Import "{importing.name}"</h2>
                        <p className="sb-muted">
                            This creates {importing.items.length} monthly budget
                            {importing.items.length === 1 ? '' : 's'}.
                        </p>

                        {dialogError && (
                            <div className="message error-message">{dialogError}</div>
                        )}

                        <div className="sb-fields">
                            <label>
                                Month
                                <select
                                    value={month}
                                    onChange={(e) => setMonth(Number(e.target.value))}
                                >
                                    {MONTHS.map((name, index) => (
                                        <option key={name} value={index + 1}>{name}</option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                Year
                                <select
                                    value={year}
                                    onChange={(e) => setYear(Number(e.target.value))}
                                >
                                    {getYearOptions(year).map((value) => (
                                        <option key={value} value={value}>{value}</option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        <fieldset className="sb-mode">
                            <legend>If you already have a budget for a category that month</legend>

                            <label>
                                <input
                                    type="radio"
                                    name="mode"
                                    value="skip"
                                    checked={mode === 'skip'}
                                    onChange={() => setMode('skip')}
                                />
                                Keep my existing budget
                            </label>

                            <label>
                                <input
                                    type="radio"
                                    name="mode"
                                    value="overwrite"
                                    checked={mode === 'overwrite'}
                                    onChange={() => setMode('overwrite')}
                                />
                                Replace it with the suggested amount
                            </label>
                        </fieldset>

                        <div className="sb-dialog-actions">
                            <button
                                type="button"
                                className="sb-cancel-button"
                                onClick={() => setImporting(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="sb-import-button"
                                onClick={handleImport}
                                disabled={saving}
                            >
                                {saving ? 'Importing...' : 'Import'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SuggestedBudgets;
