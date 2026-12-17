const { HttpError } = require('../utils/httpError');

// The one place that talks to the Gemini API. Used by the SMS scan and the chat.

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 40000;

// request: the generateContent body (contents, tools, generationConfig, ...)
// messages: user-facing texts for { notConfigured, busy, failed }
// Returns the parsed response body.
const generateContent = async (request, messages, timeoutMs = REQUEST_TIMEOUT_MS) => {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new HttpError(503, messages.notConfigured);
    }

    const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';

    let response;

    try {
        response = await fetch(`${API_BASE}/${model}:generateContent`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey
            },
            body: JSON.stringify(request),
            signal: AbortSignal.timeout(timeoutMs)
        });
    } catch (error) {
        console.error('Gemini request failed:', error.message);
        throw new HttpError(502, 'The AI service did not respond. Please try again.');
    }

    // 429: our quota is used up. 503: the model itself is overloaded.
    if (response.status === 429 || response.status === 503) {
        throw new HttpError(503, messages.busy);
    }

    if (!response.ok) {
        const detail = await response.text().catch(() => '');
        console.error('Gemini error', response.status, detail.slice(0, 500));
        throw new HttpError(502, messages.failed);
    }

    try {
        return await response.json();
    } catch (error) {
        console.error('Gemini response could not be read:', error.message);
        throw new HttpError(502, messages.failed);
    }
};

module.exports = {
    generateContent
};
