import {
    CartesianGrid,
    Line,
    LineChart,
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
    formatDay,
    getNiceTicks
} from './chartTheme';

const LINES = [
    { key: 'income', dataKey: 'cumulativeIncome' },
    { key: 'expense', dataKey: 'cumulativeExpenses' }
];

function CumulativeTooltip({ active, payload, label }) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    const row = payload[0].payload;

    return (
        <div className="chart-tooltip">
            <div className="chart-tooltip-title">Up to {formatDay(label)}</div>

            {LINES.map(({ key, dataKey }) => (
                <div className="chart-tooltip-row" key={key}>
                    <span
                        className="chart-tooltip-key"
                        style={{ background: SERIES[key].color }}
                    />
                    <strong>{formatCurrency(row[dataKey])}</strong>
                    <span>{SERIES[key].label}</span>
                </div>
            ))}
        </div>
    );
}

// Running totals of income and expenses, day by day through the period
function CumulativeChart({ data }) {
    const last = data[data.length - 1];
    const ticks = getNiceTicks(
        last ? Math.max(last.cumulativeIncome, last.cumulativeExpenses) : 0
    );

    return (
        <div className="report-chart" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
                <LineChart
                    data={data}
                    margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
                >
                    <CartesianGrid vertical={false} stroke={INK.grid} />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatDay}
                        tick={{ fill: INK.secondary, fontSize: 12 }}
                        axisLine={{ stroke: INK.axis }}
                        tickLine={false}
                        interval="preserveStartEnd"
                        minTickGap={32}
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
                        content={<CumulativeTooltip />}
                        cursor={{ stroke: INK.axis }}
                    />
                    {LINES.map(({ key, dataKey }) => (
                        <Line
                            key={key}
                            // Totals step up on the day of a transaction
                            type="stepAfter"
                            dataKey={dataKey}
                            name={SERIES[key].label}
                            stroke={SERIES[key].color}
                            strokeWidth={2}
                            // A line needs two points; show a dot for a single day
                            dot={
                                data.length === 1
                                    ? { r: 4, fill: SERIES[key].color }
                                    : false
                            }
                            activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2 }}
                        />
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export default CumulativeChart;
