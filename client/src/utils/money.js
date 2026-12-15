const vnd = new Intl.NumberFormat('vi-VN');

// 2500000 -> "2.500.000 ₫"
export const formatMoney = (amount) => `${vnd.format(Number(amount) || 0)} ₫`;

// { min_income: 10000000, max_income: 20000000 } -> "10.000.000 ₫ - 20.000.000 ₫"
// A range with no maximum reads "40.000.000 ₫ and above"
export const formatIncomeRange = (range) => {
    if (range.max_income === null) {
        return range.min_income > 0
            ? `${formatMoney(range.min_income)} and above`
            : 'Any income';
    }

    return `${formatMoney(range.min_income)} - ${formatMoney(range.max_income)}`;
};
