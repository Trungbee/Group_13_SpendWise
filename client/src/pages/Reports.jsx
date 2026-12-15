import { useEffect, useState } from 'react';
import { getReport } from '../services/reportService';
import { PERIOD_PRESETS, getPresetRange } from '../utils/reportPeriods';
import MonthlyChart from '../components/reports/MonthlyChart';
import CategoryChart from '../components/reports/CategoryChart';
import CategoryDonut from '../components/reports/CategoryDonut';
import CumulativeChart from '../components/reports/CumulativeChart';
import WeekdayChart from '../components/reports/WeekdayChart';
import {
    SERIES,
    formatCurrency,
    formatDay,
    formatMonth,
    formatPercent
} from '../components/reports/chartTheme';

const CUSTOM = 'custom';

function SeriesLegend() {
    return (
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
    );
}

// Breakdown of one transaction type by category: chart plus table view
function CategorySection({ title, rows, emptyText, children }) {
    return (
        <section className="report-card">
            <h2>{title}</h2>

            {rows.length === 0 ? (
                <p className="report-empty">{emptyText}</p>
            ) : (
                <>
                    {children}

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
                            {' '}from {formatDay(report.range.startDate)} to{' '}
                            {formatDay(report.range.endDate)}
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

                                <SeriesLegend />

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
                                    title="Share of expenses by category"
                                    rows={report.categories.expense}
                                    emptyText="No expenses in this period."
                                >
                                    <CategoryDonut
                                        data={report.categories.expense}
                                        label="Expenses"
                                    />
                                </CategorySection>
                                <CategorySection
                                    title="Share of income by category"
                                    rows={report.categories.income}
                                    emptyText="No income in this period."
                                >
                                    <CategoryDonut
                                        data={report.categories.income}
                                        label="Income"
                                    />
                                </CategorySection>
                            </div>

                            <div className="report-grid">
                                <CategorySection
                                    title="Expenses by category"
                                    rows={report.categories.expense}
                                    emptyText="No expenses in this period."
                                >
                                    <CategoryChart
                                        data={report.categories.expense}
                                        color={SERIES.expense.color}
                                    />
                                </CategorySection>
                                <CategorySection
                                    title="Income by category"
                                    rows={report.categories.income}
                                    emptyText="No income in this period."
                                >
                                    <CategoryChart
                                        data={report.categories.income}
                                        color={SERIES.income.color}
                                    />
                                </CategorySection>
                            </div>

                            <section className="report-card">
                                <h2>Cumulative income and expenses</h2>

                                <SeriesLegend />

                                <CumulativeChart data={report.daily} />

                                <details className="report-table-toggle">
                                    <summary>View as table</summary>
                                    <table className="report-table">
                                        <thead>
                                            <tr>
                                                <th>Date</th>
                                                <th>Income to date</th>
                                                <th>Expenses to date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {/* Totals only change on days with transactions */}
                                            {report.daily
                                                .filter((row) => row.totalIncome || row.totalExpenses)
                                                .map((row) => (
                                                    <tr key={row.date}>
                                                        <td>{formatDay(row.date)}</td>
                                                        <td>{formatCurrency(row.cumulativeIncome)}</td>
                                                        <td>{formatCurrency(row.cumulativeExpenses)}</td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                </details>
                            </section>

                            <section className="report-card">
                                <h2>Average spending by day of the week</h2>

                                {summary.expenseCount === 0 ? (
                                    <p className="report-empty">
                                        No expenses in this period.
                                    </p>
                                ) : (
                                    <>
                                        <WeekdayChart data={report.weekdays} />

                                        <details className="report-table-toggle">
                                            <summary>View as table</summary>
                                            <table className="report-table">
                                                <thead>
                                                    <tr>
                                                        <th>Day</th>
                                                        <th>Average</th>
                                                        <th>Total</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {report.weekdays.map((row) => (
                                                        <tr key={row.weekday}>
                                                            <td>{row.weekday}</td>
                                                            <td>{formatCurrency(row.averageExpenses)}</td>
                                                            <td>{formatCurrency(row.totalExpenses)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </details>
                                    </>
                                )}
                            </section>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export default Reports;
