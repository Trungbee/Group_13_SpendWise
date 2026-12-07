
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

function MainLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const navigationItems = [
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
        }
    ];

    const closeSidebar = () => {
        setSidebarOpen(false);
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
                    MAIN MENU
                </div>

                <nav className="sidebar-navigation">
                    {navigationItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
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

                    <span className="topbar-title">Personal Finance Manager</span>
                </header>

                <main className="app-content">
                    {children || <Outlet />}
                </main>
            </div>
        </div>
    );
}

export default MainLayout;
