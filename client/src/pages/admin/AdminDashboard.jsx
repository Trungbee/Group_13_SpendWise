import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getSystemStats } from '../../services/adminService';
import { RoleBadge, StatusBadge } from './adminUi';
import { formatDate } from '../../utils/formatDate';

const formatNumber = (value) => Number(value || 0).toLocaleString('vi-VN');

function AdminDashboard() {
    const { user } = useAuth();

    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await getSystemStats();
                setStats(response.data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load system statistics.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const tiles = stats
        ? [
            {
                label: 'Registered users',
                value: stats.totalUsers,
                note: `${formatNumber(stats.newUsersThisMonth)} new this month`
            },
            {
                label: 'Active users',
                value: stats.activeUsers,
                note: `${formatNumber(stats.disabledUsers)} disabled`
            },
            {
                label: 'Admin accounts',
                value: stats.adminCount,
                note: 'Including you'
            },
            {
                label: 'Transactions',
                value: stats.totalTransactions,
                note: `${formatNumber(stats.transactionsThisMonth)} dated this month`
            },
            {
                label: 'Categories',
                value: stats.totalCategories,
                note: `${formatNumber(stats.inactiveCategories)} inactive`
            }
        ]
        : [];

    return (
        <div className="admin-page">
            <div className="admin-header">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p>Signed in as {user?.username}. System overview.</p>
                </div>

                <div className="admin-header-actions">
                    <Link to="/admin/users" className="admin-button">
                        Manage users
                    </Link>
                    <Link to="/admin/categories" className="admin-button secondary">
                        Manage categories
                    </Link>
                </div>
            </div>

            {loading && <p>Loading system statistics...</p>}

            {error && (
                <div className="message error-message">{error}</div>
            )}

            {!loading && !error && stats && (
                <>
                    <div className="admin-tiles">
                        {tiles.map((tile) => (
                            <div className="admin-tile" key={tile.label}>
                                <span>{tile.label}</span>
                                <strong>{formatNumber(tile.value)}</strong>
                                <small>{tile.note}</small>
                            </div>
                        ))}
                    </div>

                    <section className="admin-card">
                        <div className="admin-card-header">
                            <h2>Newest accounts</h2>
                            <Link to="/admin/users">View all users</Link>
                        </div>

                        {stats.recentUsers.length === 0 ? (
                            <p className="admin-empty">No accounts yet.</p>
                        ) : (
                            <div className="admin-table-wrap">
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>User</th>
                                            <th>Role</th>
                                            <th>Status</th>
                                            <th>Joined</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stats.recentUsers.map((account) => (
                                            <tr key={account.id}>
                                                <td>
                                                    <div className="admin-user-cell">
                                                        <strong>{account.username}</strong>
                                                        <span>{account.email}</span>
                                                    </div>
                                                </td>
                                                <td><RoleBadge role={account.role} /></td>
                                                <td><StatusBadge active={account.status === 'active'} /></td>
                                                <td>{formatDate(account.created_at)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}

export default AdminDashboard;
