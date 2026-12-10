import api from './api';

// Get categories, optionally filtered by type.
// Inactive categories are left out unless includeInactive is true
// (useful for filtering existing records).
export const getCategories = async (type = '', includeInactive = false) => {
    const params = {};

    if (type) params.type = type;
    if (includeInactive) params.includeInactive = 'true';

    const response = await api.get('/categories', { params });

    return response.data;
};
