import api from './api';

// Get the logged-in user's profile
export const getProfile = async () => {
    const response = await api.get('/users/me');
    return response.data;
};

// Update username and email
export const updateProfile = async (profileData) => {
    const response = await api.put('/users/me', profileData);
    return response.data;
};

// Change password: { currentPassword, newPassword }
export const changePassword = async (passwordData) => {
    const response = await api.put('/users/me/password', passwordData);
    return response.data;
};
