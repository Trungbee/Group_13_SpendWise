import api from './api';

// Get system-wide statistics for the admin dashboard
export const getSystemStats = async () => {
    const response = await api.get('/admin/stats');
    return response.data;
};

// ---------- Users ----------

// filters: { search, status, role, limit, offset }
export const getUsers = async (filters = {}) => {
    const response = await api.get('/admin/users', { params: filters });
    return response.data;
};

// status: 'active' | 'disabled'
export const setUserStatus = async (userId, status) => {
    const response = await api.patch(`/admin/users/${userId}/status`, { status });
    return response.data;
};

// role: 'user' | 'admin'
export const setUserRole = async (userId, role) => {
    const response = await api.patch(`/admin/users/${userId}/role`, { role });
    return response.data;
};

// ---------- Categories ----------

export const getAdminCategories = async (type = '') => {
    const response = await api.get('/admin/categories', {
        params: type ? { type } : {}
    });
    return response.data;
};

export const createCategory = async (category) => {
    const response = await api.post('/admin/categories', category);
    return response.data;
};

export const updateCategory = async (categoryId, category) => {
    const response = await api.put(`/admin/categories/${categoryId}`, category);
    return response.data;
};

export const setCategoryStatus = async (categoryId, isActive) => {
    const response = await api.patch(`/admin/categories/${categoryId}/status`, {
        isActive
    });
    return response.data;
};

export const deleteCategory = async (categoryId) => {
    const response = await api.delete(`/admin/categories/${categoryId}`);
    return response.data;
};
