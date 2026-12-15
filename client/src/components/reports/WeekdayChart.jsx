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
    getNiceTicks
} from './chartTheme';

function WeekdayTooltip({ active, payload }) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    const row = payload[0].payload;

    return (
        <div className="chart-tooltip">
            <div className="chart-tooltip-title">{row.weekday}</div>

            <div className="chart-tooltip-row">
                <span
                    className="chart-tooltip-key"
                    style={{ background: SERIES.expense.color }}
                />
                <strong>{formatCurrency(row.averageExpenses)}</strong>
                <span>average per day</span>
            </div>

            <div className="chart-tooltip-row">
                <span className="chart-tooltip-key-spacer" />
                <strong>{formatCurrency(row.totalExpenses)}</strong>
                <span>total</span>
            </div>
        </div>
    );
}

// Average spending on each day of the week, Monday first
function WeekdayChart({ data }) {
    const ticks = getNiceTicks(
        Math.max(0, ...data.map((row) => row.averageExpenses))
    );

    return (
        <div className="report-chart" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={data}
                    margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                >
                    <CartesianGrid vertical={false} stroke={INK.grid} />
                    <XAxis
                        dataKey="weekday"
                        tickFormatter={(name) => name.slice(0, 3)}
                        tick={{ fill: INK.secondary, fontSize: 12 }}
                        axisLine={{ stroke: INK.axis }}
                        tickLine={false}
                        interval={0}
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
                        content={<WeekdayTooltip />}
                        cursor={{ fill: INK.hover, stroke: 'none' }}
                    />
                    <Bar
                        dataKey="averageExpenses"
                        name="Average spending"
                        fill={SERIES.expense.color}
                        maxBarSize={40}
                        radius={[4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default WeekdayChart;
