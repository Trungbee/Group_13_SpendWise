import api from './api';

// Active income ranges with their active plans
export const getSuggestedBudgets = async () => {
    const response = await api.get('/suggested-budgets');
    return response.data;
};

// payload: { month, year, mode: 'skip' | 'overwrite' }
export const importSuggestedPlan = async (planId, payload) => {
    const response = await api.post(`/suggested-budgets/plans/${planId}/import`, payload);
    return response.data;
};
