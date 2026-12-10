import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSystemStats } from '../../services/adminService';

const STAT_CARDS = [
    { key: 'totalUsers', label: 'Registered Users' },
    { key: 'activeUsers', label: 'Active Users' },
    { key: 'disabledUsers', label: 'Disabled Users' },
    { key: 'newUsersThisMonth', label: 'New Users This Month' },
    { key: 'totalTransactions', label: 'Total Transactions' },
    { key: 'totalCategories', label: 'Categories' }
];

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

    return (
        <div className="dashboard-page">
            <section className="dashboard-overview">
                <h1>Admin Dashboard</h1>
                <p>Signed in as {user?.username}. System overview.</p>

                {loading && <p>Loading system statistics...</p>}

                {error && (
                    <p className="dashboard-error">{error}</p>
                )}

                {!loading && !error && stats && (
                    <div className="summary-grid">
                        {STAT_CARDS.map((card) => (
                            <div className="summary-card" key={card.key}>
                                <h3>{card.label}</h3>
                                <p>
                                    {Number(stats[card.key]).toLocaleString('vi-VN')}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

export default AdminDashboard;
