const chatService = require('../services/chatService');
const { sendError } = require('../utils/httpError');

// POST /api/chat  { message, history: [{ role, text }], today }
const sendMessage = async (req, res) => {
    try {
        const result = await chatService.sendMessage(req.user.id, req.body);

        return res.status(200).json({
            message: 'Reply generated successfully.',
            data: result
        });
    } catch (error) {
        return sendError(res, error, 'Chat API');
    }
};

module.exports = {
    sendMessage
};
