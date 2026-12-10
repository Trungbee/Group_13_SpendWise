import {
    Bar,
    BarChart,
    LabelList,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import {
    INK,
    formatCompact,
    formatCurrency,
    formatPercent
} from './chartTheme';

const ROW_HEIGHT = 36;

function CategoryTooltip({ active, payload, color }) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    const row = payload[0].payload;

    return (
        <div className="chart-tooltip">
            <div className="chart-tooltip-title">{row.categoryName}</div>

            <div className="chart-tooltip-row">
                <span
                    className="chart-tooltip-key"
                    style={{ background: color }}
                />
                <strong>{formatCurrency(row.total)}</strong>
                <span>{formatPercent(row.percentage)} of total</span>
            </div>

            <div className="chart-tooltip-row">
                <span className="chart-tooltip-key-spacer" />
                <strong>{row.transactionCount}</strong>
                <span>
                    {row.transactionCount === 1 ? 'transaction' : 'transactions'}
                </span>
            </div>
        </div>
    );
}

// Ranked horizontal bars, largest first, one color; each bar carries its
// amount at the tip, so the value axis is hidden
function CategoryChart({ data, color }) {
    const height = data.length * ROW_HEIGHT + 16;

    return (
        <div className="report-chart" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ top: 8, right: 72, bottom: 8, left: 0 }}
                    barCategoryGap={8}
                >
                    <XAxis type="number" hide domain={[0, 'dataMax']} />
                    <YAxis
                        type="category"
                        dataKey="categoryName"
                        width="auto"
                        tick={{ fill: INK.primary, fontSize: 13 }}
                        axisLine={{ stroke: INK.axis }}
                        tickLine={false}
                    />
                    <Tooltip
                        content={<CategoryTooltip color={color} />}
                        cursor={{ fill: INK.hover, stroke: 'none' }}
                    />
                    <Bar
                        dataKey="total"
                        fill={color}
                        maxBarSize={20}
                        radius={[0, 4, 4, 0]}
                    >
                        <LabelList
                            dataKey="total"
                            position="right"
                            formatter={formatCompact}
                            fill={INK.primary}
                            fontSize={12}
                        />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default CategoryChart;
