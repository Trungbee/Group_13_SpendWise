import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
    getUsers,
    setUserRole,
    setUserStatus
} from '../../services/adminService';
import { RoleBadge, StatusBadge } from './adminUi';
import { formatDate } from '../../utils/formatDate';

const PAGE_SIZE = 20;

function UserManagement() {
    const { user: currentUser } = useAuth();

    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [role, setRole] = useState('');
    const [page, setPage] = useState(1);

    const [users, setUsers] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busyId, setBusyId] = useState(null);

    useEffect(() => {
        let cancelled = false;

        const fetchUsers = async () => {
            try {
                setLoading(true);
                setError('');

                const filters = {
                    limit: PAGE_SIZE,
                    offset: (page - 1) * PAGE_SIZE
                };

                if (search) filters.search = search;
                if (status) filters.status = status;
                if (role) filters.role = role;

                const response = await getUsers(filters);

                if (!cancelled) {
                    setUsers(response.data.users);
                    setTotal(response.data.total);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        'Unable to load users.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchUsers();

        return () => {
            cancelled = true;
        };
    }, [search, status, role, page]);

    const handleSearch = (event) => {
        event.preventDefault();
        setSearch(searchInput.trim());
        setPage(1);
    };

    // Replace one row with the server's updated copy, keeping its counts
    const replaceUser = (updated) => {
        setUsers((previous) =>
            previous.map((row) =>
                row.id === updated.id ? { ...row, ...updated } : row
            )
        );
    };

    const runAction = async (account, action, successMessage) => {
        try {
            setBusyId(account.id);
            setError('');
            setNotice('');

            const response = await action();

            replaceUser(response.data);
            setNotice(successMessage);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to update this account.'
            );
        } finally {
            setBusyId(null);
        }
    };

    const handleToggleStatus = (account) => {
        const disabling = account.status === 'active';

        const confirmed = window.confirm(
            disabling
                ? `Disable ${account.username}? They will be signed out and cannot log in until the account is enabled again.`
                : `Enable ${account.username}? They will be able to log in again.`
        );

        if (!confirmed) return;

        runAction(
            account,
            () => setUserStatus(account.id, disabling ? 'disabled' : 'active'),
            `${account.username} is now ${disabling ? 'disabled' : 'active'}.`
        );
    };

    const handleToggleRole = (account) => {
        const promoting = account.role === 'user';

        const confirmed = window.confirm(
            promoting
                ? `Make ${account.username} an admin? Admins only see the admin area, so they will lose access to their own transactions, budgets and reports while they are an admin.`
                : `Make ${account.username} a regular user? They will lose admin access and get their personal finance pages back.`
        );

        if (!confirmed) return;

        runAction(
            account,
            () => setUserRole(account.id, promoting ? 'admin' : 'user'),
            `${account.username} is now ${promoting ? 'an admin' : 'a regular user'}.`
        );
    };

    const firstShown = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const lastShown = Math.min(page * PAGE_SIZE, total);
    const hasNextPage = page * PAGE_SIZE < total;

    return (
        <div className="admin-page">
            <div className="admin-header">
                <div>
                    <h1>User Management</h1>
                    <p>View accounts, disable or enable them, and change roles.</p>
                </div>
            </div>

            {/* Filters */}
            <form className="admin-toolbar" onSubmit={handleSearch}>
                <input
                    type="search"
                    placeholder="Search username or email..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    aria-label="Search users"
                />
                <button type="submit" className="admin-button">
                    Search
                </button>

                <select
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value);
                        setPage(1);
                    }}
                    aria-label="Filter by status"
                >
                    <option value="">All statuses</option>
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                </select>

                <select
                    value={role}
                    onChange={(e) => {
                        setRole(e.target.value);
                        setPage(1);
                    }}
                    aria-label="Filter by role"
                >
                    <option value="">All roles</option>
                    <option value="user">Users</option>
                    <option value="admin">Admins</option>
                </select>
            </form>

            {notice && (
                <div className="message success-message">{notice}</div>
            )}

            {error && (
                <div className="message error-message">{error}</div>
            )}

            <section className={`admin-card ${loading ? 'is-refreshing' : ''}`}>
                {!loading && users.length === 0 ? (
                    <p className="admin-empty">No accounts match these filters.</p>
                ) : (
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th className="numeric">Transactions</th>
                                    <th>Joined</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((account) => {
                                    const isSelf = account.id === currentUser?.id;
                                    const busy = busyId === account.id;

                                    return (
                                        <tr key={account.id}>
                                            <td>
                                                <div className="admin-user-cell">
                                                    <strong>{account.username}</strong>
                                                    <span>{account.email}</span>
                                                </div>
                                            </td>
                                            <td><RoleBadge role={account.role} /></td>
                                            <td><StatusBadge active={account.status === 'active'} /></td>
                                            <td className="numeric">
                                                {account.transaction_count.toLocaleString('vi-VN')}
                                            </td>
                                            <td>{formatDate(account.created_at)}</td>
                                            <td>
                                                {isSelf ? (
                                                    <span className="admin-muted">This is you</span>
                                                ) : (
                                                    <div className="admin-actions">
                                                        <button
                                                            type="button"
                                                            className={`admin-small-button ${account.status === 'active' ? 'danger' : ''}`}
                                                            onClick={() => handleToggleStatus(account)}
                                                            disabled={busy}
                                                        >
                                                            {account.status === 'active' ? 'Disable' : 'Enable'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="admin-small-button"
                                                            onClick={() => handleToggleRole(account)}
                                                            disabled={busy}
                                                        >
                                                            {account.role === 'user' ? 'Make admin' : 'Make user'}
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="admin-pagination">
                    <span>
                        {loading && users.length === 0
                            ? 'Loading...'
                            : `Showing ${firstShown}–${lastShown} of ${total}`}
                    </span>

                    <div className="admin-actions">
                        <button
                            type="button"
                            className="admin-small-button"
                            onClick={() => setPage((value) => value - 1)}
                            disabled={page === 1 || loading}
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            className="admin-small-button"
                            onClick={() => setPage((value) => value + 1)}
                            disabled={!hasNextPage || loading}
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default UserManagement;
