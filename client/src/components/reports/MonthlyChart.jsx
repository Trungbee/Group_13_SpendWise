import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import {
    INK,
    SERIES,
    formatCompact,
    formatCurrency,
    formatMonth,
    getNiceTicks
} from './chartTheme';

// Hover readout: every series for the hovered month, value first, keyed by a
// short line in the series color
function MonthlyTooltip({ active, payload, label }) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    const row = payload[0].payload;

    return (
        <div className="chart-tooltip">
            <div className="chart-tooltip-title">{formatMonth(label)}</div>

            {['income', 'expense'].map((key) => (
                <div className="chart-tooltip-row" key={key}>
                    <span
                        className="chart-tooltip-key"
                        style={{ background: SERIES[key].color }}
                    />
                    <strong>
                        {formatCurrency(
                            key === 'income' ? row.totalIncome : row.totalExpenses
                        )}
                    </strong>
                    <span>{SERIES[key].label}</span>
                </div>
            ))}

            <div className="chart-tooltip-row chart-tooltip-net">
                <span className="chart-tooltip-key-spacer" />
                <strong>{formatCurrency(row.net)}</strong>
                <span>Net</span>
            </div>
        </div>
    );
}

// Grouped columns: income and expenses side by side for each month
function MonthlyChart({ data }) {
    const maxValue = Math.max(
        0,
        ...data.map((row) => Math.max(row.totalIncome, row.totalExpenses))
    );
    const ticks = getNiceTicks(maxValue);

    return (
        <div className="report-chart" style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={data}
                    margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                    barGap={2}
                    barCategoryGap="30%"
                >
                    <CartesianGrid
                        vertical={false}
                        stroke={INK.grid}
                    />
                    <XAxis
                        dataKey="month"
                        tickFormatter={formatMonth}
                        tick={{ fill: INK.secondary, fontSize: 12 }}
                        axisLine={{ stroke: INK.axis }}
                        tickLine={false}
                        interval="preserveStartEnd"
                    />
                    <YAxis
                        width="auto"
                        ticks={ticks}
                        domain={[0, ticks[ticks.length - 1]]}
                        interval={0}
                        tickFormatter={formatCompact}
                        tick={{ fill: INK.secondary, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip
                        content={<MonthlyTooltip />}
                        cursor={{ fill: INK.hover, stroke: 'none' }}
                    />
                    <Bar
                        dataKey="totalIncome"
                        name={SERIES.income.label}
                        fill={SERIES.income.color}
                        maxBarSize={24}
                        radius={[4, 4, 0, 0]}
                    />
                    <Bar
                        dataKey="totalExpenses"
                        name={SERIES.expense.label}
                        fill={SERIES.expense.color}
                        maxBarSize={24}
                        radius={[4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default MonthlyChart;
