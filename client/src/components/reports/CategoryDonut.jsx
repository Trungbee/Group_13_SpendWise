import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
    formatCompact,
    formatCurrency,
    formatPercent,
    getCategoryColor
} from './chartTheme';

function DonutTooltip({ active, payload }) {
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
                    style={{ background: row.fill }}
                />
                <strong>{formatPercent(row.percentage)}</strong>
                <span>{formatCurrency(row.total)}</span>
            </div>
        </div>
    );
}

// Share of each category in the total. Slices and legend follow the fixed
// category order, so a category keeps its color and place between periods.
function CategoryDonut({ data, label }) {
    const slices = [...data]
        .sort((a, b) => a.colorIndex - b.colorIndex)
        .map((row) => ({ ...row, fill: getCategoryColor(row.colorIndex) }));
    const total = data.reduce((sum, row) => sum + row.total, 0);

    return (
        <div className="report-donut">
            <div className="report-donut-chart">
                <div className="report-donut-center">
                    <strong>{formatCompact(total)}</strong>
                    <span>{label}</span>
                </div>

                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={slices}
                            dataKey="total"
                            nameKey="categoryName"
                            innerRadius="62%"
                            outerRadius="100%"
                            startAngle={90}
                            endAngle={-270}
                            stroke="#ffffff"
                            strokeWidth={slices.length > 1 ? 2 : 0}
                        />
                        <Tooltip content={<DonutTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
            </div>

            <ul className="report-donut-legend">
                {slices.map((row) => (
                    <li key={row.categoryId}>
                        <span
                            className="report-legend-swatch"
                            style={{ background: row.fill }}
                        />
                        <span className="report-donut-name">{row.categoryName}</span>
                        <strong>{formatPercent(row.percentage)}</strong>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default CategoryDonut;
