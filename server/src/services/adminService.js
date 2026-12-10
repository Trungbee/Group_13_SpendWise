const adminModel = require('../models/adminModel');
const { notFound, conflict } = require('../utils/httpError');

const USER_STATUSES = ['active', 'disabled'];
const USER_ROLES = ['user', 'admin'];

const validateId = (id, fieldName) => {
    const value = Number(id);

    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(`${fieldName} must be a valid positive integer.`);
    }

    return value;
};

// ---------- System statistics ----------

const getSystemStats = async () => {
    const [users, adminCount, transactions, categories, recentUsers] =
        await Promise.all([
            adminModel.getUserStats(),
            adminModel.countAdmins(),
            adminModel.getTransactionStats(),
            adminModel.getCategoryStats(),
            adminModel.findRecentUsers(5)
        ]);

    return {
        ...users,
        adminCount,
        ...transactions,
        ...categories,
        recentUsers
    };
};

// ---------- User management ----------

const listUsers = async (query = {}) => {
    const filters = {};

    if (query.search) {
        filters.search = String(query.search).trim().slice(0, 100);
    }

    if (query.status) {
        if (!USER_STATUSES.includes(query.status)) {
            throw new Error('Status must be active or disabled.');
        }
        filters.status = query.status;
    }

    if (query.role) {
        if (!USER_ROLES.includes(query.role)) {
            throw new Error('Role must be user or admin.');
        }
        filters.role = query.role;
    }

    const limit = query.limit === undefined ? 20 : Number(query.limit);
    const offset = query.offset === undefined ? 0 : Number(query.offset);

    if (!Number.isInteger(limit) || limit <= 0) {
        throw new Error('Limit must be a positive integer.');
    }

    if (!Number.isInteger(offset) || offset < 0) {
        throw new Error('Offset must be a non-negative integer.');
    }

    filters.limit = Math.min(limit, 100);
    filters.offset = offset;

    const [users, total] = await Promise.all([
        adminModel.findUsers(filters),
        adminModel.countUsers(filters)
    ]);

    return {
        users,
        total,
        limit: filters.limit,
        offset: filters.offset
    };
};

// Load the target account and refuse changes to the admin's own account,
// so an admin can never lock themselves out
const getManageableUser = async (actorId, targetId) => {
    const userId = validateId(targetId, 'User ID');

    if (userId === actorId) {
        throw new Error('You cannot change your own account here.');
    }

    const user = await adminModel.findUserById(userId);

    if (!user) {
        throw notFound('User not found.');
    }

    return user;
};

// Taking an admin out of service must leave at least one active admin
const ensureAnotherActiveAdmin = async (user) => {
    if (user.role !== 'admin' || user.status !== 'active') {
        return;
    }

    if ((await adminModel.countOtherActiveAdmins(user.id)) === 0) {
        throw conflict('At least one active admin account must remain.');
    }
};

const setUserStatus = async (actorId, targetId, data = {}) => {
    const user = await getManageableUser(actorId, targetId);

    if (!USER_STATUSES.includes(data.status)) {
        throw new Error('Status must be active or disabled.');
    }

    if (data.status === 'disabled') {
        await ensureAnotherActiveAdmin(user);
    }

    await adminModel.updateUserStatus(user.id, data.status);

    return await adminModel.findUserById(user.id);
};

const setUserRole = async (actorId, targetId, data = {}) => {
    const user = await getManageableUser(actorId, targetId);

    if (!USER_ROLES.includes(data.role)) {
        throw new Error('Role must be user or admin.');
    }

    if (data.role === 'user') {
        await ensureAnotherActiveAdmin(user);
    }

    await adminModel.updateUserRole(user.id, data.role);

    return await adminModel.findUserById(user.id);
};

module.exports = {
    getSystemStats,
    listUsers,
    setUserStatus,
    setUserRole
};
