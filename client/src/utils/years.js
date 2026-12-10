// Year choices for budget selects: two years back and two years ahead of the
// current year, plus the selected year in case it falls outside that range
export const getYearOptions = (selectedYear) => {
    const currentYear = new Date().getFullYear();
    const years = new Set();

    for (let offset = -2; offset <= 2; offset += 1) {
        years.add(currentYear + offset);
    }

    if (selectedYear) {
        years.add(Number(selectedYear));
    }

    return [...years].sort((a, b) => a - b);
};
