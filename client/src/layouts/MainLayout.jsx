
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ChatWidget from '../components/chat/ChatWidget';

// Pages that show transactions, reloaded when the assistant saves one
const TRANSACTION_PAGES = ['/dashboard', '/transactions', '/budgets', '/reports'];

const USER_NAVIGATION = [
    {
        label: 'Dashboard',
        path: '/dashboard',
        icon: '▦'
    },
    {
        label: 'Transactions',
        path: '/transactions',
        icon: '⇄'
    },
    {
        label: 'Budgets',
        path: '/budgets',
        icon: '◫'
    },
    {
        label: 'Suggested Budgets',
        path: '/suggested-budgets',
        icon: '✦'
    },
    {
        label: 'Reports',
        path: '/reports',
        icon: '◔'
    },
    {
        label: 'Profile',
        path: '/profile',
        icon: '◉'
    }
];

const ADMIN_NAVIGATION = [
    {
        label: 'Admin Dashboard',
        path: '/admin',
        icon: '▦'
    },
    {
        label: 'Users',
        path: '/admin/users',
        icon: '◎'
    },
    {
        label: 'Categories',
        path: '/admin/categories',
        icon: '☰'
    },
    {
        label: 'Suggested Budgets',
        path: '/admin/suggested-budgets',
        icon: '✦'
    },
    {
        label: 'Profile',
        path: '/profile',
        icon: '◉'
    }
];

function MainLayout({ children }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const { pathname } = useLocation();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [pageKey, setPageKey] = useState(0);

    const isAdmin = user?.role === 'admin';

    const navigationItems = isAdmin ? ADMIN_NAVIGATION : USER_NAVIGATION;

    const closeSidebar = () => {
        setSidebarOpen(false);
    };

    const handleTransactionSaved = () => {
        if (TRANSACTION_PAGES.includes(pathname)) {
            setPageKey((key) => key + 1);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="app-layout">
            {sidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={closeSidebar}
                />
            )}

            <aside className={`app-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
                <div className="sidebar-brand">
                    <div className="brand-icon">S</div>
                    <span>SpendWise</span>
                </div>

                <div className="sidebar-section-label">
                    {isAdmin ? 'ADMINISTRATION' : 'MAIN MENU'}
                </div>

                <nav className="sidebar-navigation">
                    {navigationItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end
                            onClick={closeSidebar}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <span className="sidebar-link-icon">
                                {item.icon}
                            </span>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-footer-icon">💰</div>
                    <div>
                        <strong>Spend smarter.</strong>
                        <p>Manage your money better.</p>
                    </div>
                </div>
            </aside>

            <div className="app-main">
                <header className="app-topbar">
                    <button
                        className="sidebar-toggle"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        aria-label="Toggle navigation"
                    >
                        ☰
                    </button>

                    <span className="topbar-title">
                        {isAdmin ? 'Administration' : 'Personal Finance Manager'}
                    </span>

                    <div className="topbar-user">
                        <Link
                            to="/profile"
                            className="topbar-user-info"
                            title="View your profile"
                        >
                            <strong>{user?.username}</strong>
                            <span>{user?.email}</span>
                        </Link>

                        <button
                            type="button"
                            className="topbar-logout"
                            onClick={handleLogout}
                        >
                            Log out
                        </button>
                    </div>
                </header>

                <main className="app-content">
                    {children || <Outlet key={pageKey} />}
                </main>
            </div>

            {user?.role === 'user' && (
                <ChatWidget
                    key={user.id}
                    userId={user.id}
                    onTransactionSaved={handleTransactionSaved}
                />
            )}
        </div>
    );
}

export default MainLayout;
