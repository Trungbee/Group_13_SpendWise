const adminService = require('../services/adminService');
const adminCategoryService = require('../services/adminCategoryService');
const { sendError } = require('../utils/httpError');

// Wrap a handler: run it, send its { status, message, data } result,
// and route any error through sendError
const handle = (context, run) => async (req, res) => {
    try {
        const { status = 200, message, data } = await run(req);
        const body = data === undefined ? { message } : { message, data };

        return res.status(status).json(body);
    } catch (error) {
        return sendError(res, error, context);
    }
};

// ---------- System statistics ----------

// GET /api/admin/stats
const getSystemStats = handle('Admin stats', async () => ({
    message: 'System statistics retrieved successfully.',
    data: await adminService.getSystemStats()
}));

// ---------- Users ----------

// GET /api/admin/users?search=&status=&role=&limit=&offset=
const listUsers = handle('Admin users', async (req) => ({
    message: 'Users retrieved successfully.',
    data: await adminService.listUsers(req.query)
}));

// PATCH /api/admin/users/:id/status  { status: 'active' | 'disabled' }
const setUserStatus = handle('Admin user status', async (req) => ({
    message: 'User status updated successfully.',
    data: await adminService.setUserStatus(req.user.id, req.params.id, req.body)
}));

// PATCH /api/admin/users/:id/role  { role: 'user' | 'admin' }
const setUserRole = handle('Admin user role', async (req) => ({
    message: 'User role updated successfully.',
    data: await adminService.setUserRole(req.user.id, req.params.id, req.body)
}));

// ---------- Categories ----------

// GET /api/admin/categories?type=
const listCategories = handle('Admin categories', async (req) => ({
    message: 'Categories retrieved successfully.',
    data: await adminCategoryService.listCategories(req.query)
}));

// POST /api/admin/categories  { name, type }
const createCategory = handle('Admin create category', async (req) => ({
    status: 201,
    message: 'Category created successfully.',
    data: await adminCategoryService.createCategory(req.body)
}));

// PUT /api/admin/categories/:id  { name, type? }
const updateCategory = handle('Admin update category', async (req) => ({
    message: 'Category updated successfully.',
    data: await adminCategoryService.updateCategory(req.params.id, req.body)
}));

// PATCH /api/admin/categories/:id/status  { isActive: boolean }
const setCategoryStatus = handle('Admin category status', async (req) => ({
    message: 'Category status updated successfully.',
    data: await adminCategoryService.setCategoryStatus(req.params.id, req.body)
}));

// DELETE /api/admin/categories/:id
const deleteCategory = handle('Admin delete category', async (req) => {
    await adminCategoryService.deleteCategory(req.params.id);

    return { message: 'Category deleted successfully.' };
});

module.exports = {
    getSystemStats,
    listUsers,
    setUserStatus,
    setUserRole,
    listCategories,
    createCategory,
    updateCategory,
    setCategoryStatus,
    deleteCategory
};
