
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import { getHomePath } from './utils/roles';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budget from './pages/Budget';
import SuggestedBudgets from './pages/SuggestedBudgets';

// Loaded on demand: it pulls in the chart library, which the other pages don't need
const Reports = lazy(() => import('./pages/Reports'));
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import CategoryManagement from './pages/admin/CategoryManagement';
import SuggestedBudgetManagement from './pages/admin/SuggestedBudgetManagement';
import Profile from './pages/Profile';

// Send a logged-in user to the home page for their role
function HomeRedirect() {
    const { user } = useAuth();

    return <Navigate to={getHomePath(user.role)} replace />;
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Public routes */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />

                    {/* Personal finance pages: regular users only */}
                    <Route
                        element={
                            <ProtectedRoute allowedRoles={['user']}>
                                <MainLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/transactions" element={<Transactions />} />
                        <Route path="/budgets" element={<Budget />} />
                        <Route path="/suggested-budgets" element={<SuggestedBudgets />} />
                        <Route
                            path="/reports"
                            element={
                                <Suspense fallback={<p className="loading-message">Loading...</p>}>
                                    <Reports />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* Admin area: admins only */}
                    <Route
                        element={
                            <ProtectedRoute allowedRoles={['admin']}>
                                <MainLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/users" element={<UserManagement />} />
                        <Route path="/admin/categories" element={<CategoryManagement />} />
                        <Route path="/admin/suggested-budgets" element={<SuggestedBudgetManagement />} />
                    </Route>

                    {/* Shared pages: any logged-in account */}
                    <Route
                        element={
                            <ProtectedRoute>
                                <MainLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route path="/profile" element={<Profile />} />
                    </Route>

                    {/* Default route: home page for the user's role */}
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <HomeRedirect />
                            </ProtectedRoute>
                        }
                    />

                    {/* Unknown routes */}
                    <Route
                        path="*"
                        element={<Navigate to="/" replace />}
                    />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
