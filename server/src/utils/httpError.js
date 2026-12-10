// An error with an HTTP status, thrown by services for cases such as
// "not found" (404) or "already exists" (409).
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
    }
}

const notFound = (message) => new HttpError(404, message);
const conflict = (message) => new HttpError(409, message);

// Send an error response using one rule for every controller:
// - HttpError: its own status and message
// - errors with a code (MySQL or other system errors): 500, details hidden
// - any other Error: a validation error, 400 with its message
const sendError = (res, error, context = 'API') => {
    if (error instanceof HttpError) {
        return res.status(error.status).json({
            message: error.message
        });
    }

    console.error(`${context} error:`, error);

    if (error.code) {
        return res.status(500).json({
            message: 'An internal server error occurred.'
        });
    }

    return res.status(400).json({
        message: error.message || 'Invalid request.'
    });
};

module.exports = {
    HttpError,
    notFound,
    conflict,
    sendError
};
