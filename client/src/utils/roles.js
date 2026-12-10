// Admins only use the admin area; regular users only use the finance pages
export const getHomePath = (role) => {
    return role === 'admin' ? '/admin' : '/dashboard';
};
