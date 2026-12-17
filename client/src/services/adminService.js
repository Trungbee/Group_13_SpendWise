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

// ---------- Suggested budgets ----------

export const getAdminSuggestedBudgets = async () => {
    const response = await api.get('/admin/suggested-budgets');
    return response.data;
};

export const createSuggestedRange = async (range) => {
    const response = await api.post('/admin/suggested-budgets/ranges', range);
    return response.data;
};

export const updateSuggestedRange = async (rangeId, range) => {
    const response = await api.put(`/admin/suggested-budgets/ranges/${rangeId}`, range);
    return response.data;
};

export const deleteSuggestedRange = async (rangeId) => {
    const response = await api.delete(`/admin/suggested-budgets/ranges/${rangeId}`);
    return response.data;
};

// plan: { name, description, is_active, items: [{ category_id, amount }] }
export const createSuggestedPlan = async (rangeId, plan) => {
    const response = await api.post(`/admin/suggested-budgets/ranges/${rangeId}/plans`, plan);
    return response.data;
};

export const updateSuggestedPlan = async (planId, plan) => {
    const response = await api.put(`/admin/suggested-budgets/plans/${planId}`, plan);
    return response.data;
};

export const deleteSuggestedPlan = async (planId) => {
    const response = await api.delete(`/admin/suggested-budgets/plans/${planId}`);
    return response.data;
};
