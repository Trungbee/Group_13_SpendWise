
import api from './api';

// Get all budgets, optionally filtered by month and year
export const getBudgets = async (filters = {}) => {
    const response = await api.get('/budgets', {
        params: filters
    });

    return response.data;
};

// Get one budget by ID
export const getBudgetById = async (id) => {
    const response = await api.get(`/budgets/${id}`);
    return response.data;
};

// Create a new budget
export const createBudget = async (budgetData) => {
    const response = await api.post('/budgets', budgetData);
    return response.data;
};

// Update an existing budget
export const updateBudget = async (id, budgetData) => {
    const response = await api.put(`/budgets/${id}`, budgetData);
    return response.data;
};

// Delete a budget
export const deleteBudget = async (id) => {
    const response = await api.delete(`/budgets/${id}`);
    return response.data;
};
