import api from './api';

// Step 1: send screenshots to the AI. Nothing is saved.
// images: [{ mime_type, data }]
export const scanScreenshots = async (images, today) => {
    const response = await api.post(
        '/transactions/import/scan',
        { images, today },
        { timeout: 120000 }
    );

    return response.data;
};

// Step 2: save the transactions the user chose
export const confirmImport = async (transactions) => {
    const response = await api.post('/transactions/import/confirm', {
        transactions
    });

    return response.data;
};
