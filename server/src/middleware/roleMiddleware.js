// Allow the request only if the logged-in user has one of the given roles.
// Must run after authMiddleware, which sets req.user.
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'You do not have permission to access this resource.'
            });
        }

        next();
    };
};

module.exports = requireRole;
