import api from './api';

// Get all categories, optionally filtered by type
export const getCategories = async (type = '') => {
    const response = await api.get('/categories', {
        params: type ? { type } : {}
    });

    return response.data;
};