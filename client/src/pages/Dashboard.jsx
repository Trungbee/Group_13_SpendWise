import { useAuth } from '../context/AuthContext';

function Dashboard() {
    const { user, logout } = useAuth();

    return (
        <div className="dashboard-page">
            <div className="dashboard-card">
                <h1>Welcome to SpendWise!</h1>

                <p>
                    Hello, {user?.username}.
                    You are successfully logged in.
                </p>

                <div className="user-info">
                    <p><strong>Email:</strong> {user?.email}</p>
                    <p><strong>Role:</strong> {user?.role}</p>
                </div>

                <button
                    className="auth-button"
                    onClick={logout}
                >
                    Log out
                </button>
            </div>
        </div>
    );
}

export default Dashboard;