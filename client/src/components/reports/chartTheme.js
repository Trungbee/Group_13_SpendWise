// Chart colors and number formats for the Reports page.
//
// Series colors are categorical slots 1 and 2 of the validated reference
// palette (blue, orange). They pass the CVD and normal-vision checks as a pair;
// orange is below 3:1 contrast on white, so every chart also has a table view.
// Red and green stay reserved for status, so they are not used as series colors.
// Income is always blue and expenses always orange, on every chart that compares
// them. The category donuts use CATEGORY_COLORS instead, with their own legend.

export const SERIES = {
    income: { label: 'Income', color: '#257de0' },
    expense: { label: 'Expenses', color: '#f47230' }
};

// The eight categorical slots of the same palette, in its validated order.
// Further categories are gray; the legend still names every one.
const CATEGORY_COLORS = [
    '#257de0', '#f47230', '#00b894', '#f2a600',
    '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'
];

export const getCategoryColor = (index) => CATEGORY_COLORS[index] || '#8a8a8a';

// Chart chrome: text uses ink colors, never the series color
export const INK = {
    primary: '#191919',
    secondary: '#666666',
    grid: '#e7e7e7',
    axis: '#c2c2c2',
    hover: 'rgba(25, 25, 25, 0.04)'
};

const currencyFormat = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
});

const compactFormat = new Intl.NumberFormat('vi-VN', {
    notation: 'compact',
    maximumFractionDigits: 1
});

export const formatCurrency = (value) => currencyFormat.format(value || 0);

// Short form for axis ticks and bar-end labels, e.g. 1,5 Tr
export const formatCompact = (value) => compactFormat.format(value || 0);

export const formatPercent = (value) => {
    return value === null || value === undefined
        ? '—'
        : `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
};

// Round axis ticks from 0 up past maxValue, about `targetCount` steps,
// each step 1, 2 or 5 times a power of ten (e.g. 0, 5M, 10M, 15M, 20M)
export const getNiceTicks = (maxValue, targetCount = 5) => {
    if (!maxValue || maxValue <= 0) {
        return [0];
    }

    const rough = maxValue / targetCount;
    const magnitude = 10 ** Math.floor(Math.log10(rough));
    const normalized = rough / magnitude;

    let multiplier = 10;

    if (normalized <= 1) {
        multiplier = 1;
    } else if (normalized <= 2) {
        multiplier = 2;
    } else if (normalized <= 5) {
        multiplier = 5;
    }

    const step = multiplier * magnitude;
    const stepCount = Math.ceil(maxValue / step);
    const ticks = [];

    // Multiply rather than add, and trim float noise (0.6000000000000001)
    for (let index = 0; index <= stepCount; index += 1) {
        ticks.push(Number((index * step).toPrecision(12)));
    }

    return ticks;
};

// 2026-03-15 -> 15/03/2026
export const formatDay = (date) => date.split('-').reverse().join('/');

// 2026-03 -> 03/2026
export const formatMonth = (month) => {
    const [year, monthNumber] = month.split('-');
    return `${monthNumber}/${year}`;
};
