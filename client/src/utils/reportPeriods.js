// Period presets for the Reports page. Each covers whole calendar months.

const pad = (value) => String(value).padStart(2, '0');

export const toDateString = (date) => {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// The last `count` months including this one: from the first day of the
// earliest month to the last day of the current month
const lastMonths = (count) => () => {
    const today = new Date();

    return {
        startDate: toDateString(new Date(today.getFullYear(), today.getMonth() - (count - 1), 1)),
        endDate: toDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0))
    };
};

export const PERIOD_PRESETS = [
    { key: 'this-month', label: 'This month', getRange: lastMonths(1) },
    {
        key: 'last-month',
        label: 'Last month',
        getRange: () => {
            const today = new Date();

            return {
                startDate: toDateString(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
                endDate: toDateString(new Date(today.getFullYear(), today.getMonth(), 0))
            };
        }
    },
    { key: 'last-3-months', label: 'Last 3 months', getRange: lastMonths(3) },
    { key: 'last-6-months', label: 'Last 6 months', getRange: lastMonths(6) },
    {
        key: 'this-year',
        label: 'This year',
        getRange: () => {
            const year = new Date().getFullYear();
            return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
        }
    },
    {
        key: 'last-year',
        label: 'Last year',
        getRange: () => {
            const year = new Date().getFullYear() - 1;
            return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
        }
    }
];

export const getPresetRange = (key) => {
    const preset = PERIOD_PRESETS.find((item) => item.key === key);
    return preset ? preset.getRange() : PERIOD_PRESETS[0].getRange();
};
