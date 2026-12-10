import api from './api';

// Get system-wide statistics for the admin dashboard
export const getSystemStats = async () => {
    const response = await api.get('/admin/stats');
    return response.data;
};
