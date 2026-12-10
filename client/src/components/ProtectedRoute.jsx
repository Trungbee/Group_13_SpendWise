import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getHomePath } from '../utils/roles';

// allowedRoles: optional list of roles that may open this route.
// A logged-in user with another role is sent to their own home page.
function ProtectedRoute({ children, allowedRoles }) {
    const { user, isAuthenticated, loading } = useAuth();

    if (loading) {
        return <p className="loading-message">Loading...</p>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to={getHomePath(user.role)} replace />;
    }

    return children;
}

export default ProtectedRoute;
