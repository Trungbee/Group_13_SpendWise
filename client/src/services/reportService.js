import api from './api';

// Get the full report (summary, monthly totals, category totals) for a period
export const getReport = async ({ startDate, endDate }) => {
    const response = await api.get('/reports', {
        params: { startDate, endDate }
    });

    return response.data;
};
