import api from './api';

// Ask the assistant. Chats are not stored on the server, so the recent
// messages are sent along: history = [{ role: 'user' | 'assistant', text }]
export const sendChatMessage = async (message, history, today) => {
    const response = await api.post(
        '/chat',
        { message, history, today },
        { timeout: 75000 }
    );

    return response.data;
};
