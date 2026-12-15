// Date helpers for YYYY-MM-DD strings, the format the API accepts.

// Is this a YYYY-MM-DD string naming a real calendar date?
const isValidDate = (date) => {
    if (
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
};

const pad = (value) => String(value).padStart(2, '0');

// Format a local Date as YYYY-MM-DD
const toDateString = (date) => {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// List every month (YYYY-MM) from the month of startDate to the month of endDate
const listMonths = (startDate, endDate) => {
    let year = Number(startDate.slice(0, 4));
    let month = Number(startDate.slice(5, 7));
    const endYear = Number(endDate.slice(0, 4));
    const endMonth = Number(endDate.slice(5, 7));

    const months = [];

    while (year < endYear || (year === endYear && month <= endMonth)) {
        months.push(`${year}-${pad(month)}`);

        month += 1;

        if (month > 12) {
            month = 1;
            year += 1;
        }
    }

    return months;
};

// List every day (YYYY-MM-DD) from startDate to endDate; empty if reversed
const listDays = (startDate, endDate) => {
    const days = [];
    const date = new Date(`${startDate}T00:00:00.000Z`);

    for (
        let day = startDate;
        day <= endDate;
        day = date.toISOString().slice(0, 10)
    ) {
        days.push(day);
        date.setUTCDate(date.getUTCDate() + 1);
    }

    return days;
};

module.exports = {
    isValidDate,
    toDateString,
    listMonths,
    listDays
};
