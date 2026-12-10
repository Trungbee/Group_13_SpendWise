import { useEffect, useState } from 'react';
import { getReport } from '../services/reportService';
import { PERIOD_PRESETS, getPresetRange } from '../utils/reportPeriods';
import MonthlyChart from '../components/reports/MonthlyChart';
import CategoryChart from '../components/reports/CategoryChart';
import {
    SERIES,
    formatCurrency,
    formatMonth,
    formatPercent
} from '../components/reports/chartTheme';

const CUSTOM = 'custom';

const formatDate = (date) => {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
};

// Breakdown of one transaction type by category: chart plus table view
function CategorySection({ title, rows, color, emptyText }) {
    return (
        <section className="report-card">
            <h2>{title}</h2>

            {rows.length === 0 ? (
                <p className="report-empty">{emptyText}</p>
            ) : (
                <>
                    <CategoryChart data={rows} color={color} />

                    <details className="report-table-toggle">
                        <summary>View as table</summary>
                        <table className="report-table">
                            <thead>
                                <tr>
                                    <th>Category</th>
                                    <th>Amount</th>
                                    <th>Share</th>
                                    <th>Transactions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.categoryId}>
                                        <td>{row.categoryName}</td>
                                        <td>{formatCurrency(row.total)}</td>
                                        <td>{formatPercent(row.percentage)}</td>
                                        <td>{row.transactionCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </details>
                </>
            )}
        </section>
    );
}

function Reports() {
    const [presetKey, setPresetKey] = useState('this-month');
    const [range, setRange] = useState(() => getPresetRange('this-month'));

    // Custom range inputs, applied only when the user presses Apply
    const [customStart, setCustomStart] = useState(range.startDate);
    const [customEnd, setCustomEnd] = useState(range.endDate);

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchReport = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await getReport(range);

                if (!cancelled) {
                    setReport(response.data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        'Unable to load the report.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchReport();

        return () => {
            cancelled = true;
        };
    }, [range]);

    const handlePresetChange = (key) => {
        setPresetKey(key);

        if (key !== CUSTOM) {
            const presetRange = getPresetRange(key);
            setRange(presetRange);
            setCustomStart(presetRange.startDate);
            setCustomEnd(presetRange.endDate);
        }
    };

    const handleApplyCustom = (event) => {
        event.preventDefault();
        setRange({ startDate: customStart, endDate: customEnd });
    };

    const summary = report?.summary;
    const isEmpty = summary && summary.transactionCount === 0;

    return (
        <div className="reports-page">
            <div className="reports-header">
                <h1>Reports</h1>
                <p>
                    Income, expenses and spending patterns
                    {report && (
                        <>
                            {' '}from {formatDate(report.range.startDate)} to{' '}
                            {formatDate(report.range.endDate)}
                        </>
                    )}
                    .
                </p>
            </div>

            {/* One filter row; it scopes every figure below */}
            <form className="reports-filters" onSubmit={handleApplyCustom}>
                <label>
                    Period
                    <select
                        value={presetKey}
                        onChange={(e) => handlePresetChange(e.target.value)}
                    >
                        {PERIOD_PRESETS.map((preset) => (
                            <option key={preset.key} value={preset.key}>
                                {preset.label}
                            </option>
                        ))}
                        <option value={CUSTOM}>Custom range</option>
                    </select>
                </label>

                {presetKey === CUSTOM && (
                    <>
                        <label>
                            From
                            <input
                                type="date"
                                value={customStart}
                                max={customEnd || undefined}
                                onChange={(e) => setCustomStart(e.target.value)}
                                required
                            />
                        </label>

                        <label>
                            To
                            <input
                                type="date"
                                value={customEnd}
                                min={customStart || undefined}
                                onChange={(e) => setCustomEnd(e.target.value)}
                                required
                            />
                        </label>

                        <button type="submit" className="reports-apply">
                            Apply
                        </button>
                    </>
                )}
            </form>

            {error && (
                <div className="message error-message">{error}</div>
            )}

            {!report && loading && <p>Loading report...</p>}

            {report && (
                // Keep the previous report on screen, dimmed, while the next one loads
                <div
                    className={`reports-body ${loading ? 'is-refreshing' : ''}`}
                    aria-busy={loading}
                >
                    <div className="report-tiles">
                        <div className="report-tile">
                            <span>Total income</span>
                            <strong>{formatCurrency(summary.totalIncome)}</strong>
                            <small>{summary.incomeCount} transactions</small>
                        </div>
                        <div className="report-tile">
                            <span>Total expenses</span>
                            <strong>{formatCurrency(summary.totalExpenses)}</strong>
                            <small>{summary.expenseCount} transactions</small>
                        </div>
                        <div className="report-tile">
                            <span>Net (income − expenses)</span>
                            <strong className={summary.net < 0 ? 'negative' : ''}>
                                {summary.net > 0 ? '+' : ''}
                                {formatCurrency(summary.net)}
                            </strong>
                            <small>{summary.net < 0 ? 'Spent more than earned' : 'Earned at least as much as spent'}</small>
                        </div>
                        <div className="report-tile">
                            <span>Savings rate</span>
                            <strong>{formatPercent(summary.savingsRate)}</strong>
                            <small>Share of income not spent</small>
                        </div>
                    </div>

                    {isEmpty ? (
                        <section className="report-card">
                            <p className="report-empty">
                                No transactions in this period.
                            </p>
                        </section>
                    ) : (
                        <>
                            <section className="report-card">
                                <h2>Income and expenses by month</h2>

                                <div className="report-legend">
                                    {['income', 'expense'].map((key) => (
                                        <span key={key}>
                                            <span
                                                className="report-legend-swatch"
                                                style={{ background: SERIES[key].color }}
                                            />
                                            {SERIES[key].label}
                                        </span>
                                    ))}
                                </div>

                                <MonthlyChart data={report.monthly} />

                                <details className="report-table-toggle">
                                    <summary>View as table</summary>
                                    <table className="report-table">
                                        <thead>
                                            <tr>
                                                <th>Month</th>
                                                <th>Income</th>
                                                <th>Expenses</th>
                                                <th>Net</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {report.monthly.map((row) => (
                                                <tr key={row.month}>
                                                    <td>{formatMonth(row.month)}</td>
                                                    <td>{formatCurrency(row.totalIncome)}</td>
                                                    <td>{formatCurrency(row.totalExpenses)}</td>
                                                    <td>{formatCurrency(row.net)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </details>
                            </section>

                            <div className="report-grid">
                                <CategorySection
                                    title="Expenses by category"
                                    rows={report.categories.expense}
                                    color={SERIES.expense.color}
                                    emptyText="No expenses in this period."
                                />
                                <CategorySection
                                    title="Income by category"
                                    rows={report.categories.income}
                                    color={SERIES.income.color}
                                    emptyText="No income in this period."
                                />
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export default Reports;
