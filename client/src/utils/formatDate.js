// Show a date or timestamp as dd/mm/yyyy (Vietnamese format)
export const formatDate = (date) => {
    return date ? new Date(date).toLocaleDateString('vi-VN') : '';
};
