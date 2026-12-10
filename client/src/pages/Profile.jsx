import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    getProfile,
    updateProfile,
    changePassword
} from '../services/profileService';

const EMPTY_PASSWORD_FORM = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
};

const formatDate = (date) => {
    return date ? new Date(date).toLocaleDateString('vi-VN') : '';
};

function Profile() {
    const { updateUser } = useAuth();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // Account information form
    const [profileForm, setProfileForm] = useState({ username: '', email: '' });
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileError, setProfileError] = useState('');
    const [profileSuccess, setProfileSuccess] = useState('');

    // Change password form
    const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await getProfile();
                setProfile(response.data);
                setProfileForm({
                    username: response.data.username,
                    email: response.data.email
                });
            } catch (err) {
                setLoadError(
                    err.response?.data?.message ||
                    'Unable to load your profile.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const profileChanged =
        profile &&
        (profileForm.username.trim() !== profile.username ||
            profileForm.email.trim().toLowerCase() !== profile.email);

    const handleProfileChange = (event) => {
        setProfileForm({
            ...profileForm,
            [event.target.name]: event.target.value
        });
        setProfileSuccess('');
    };

    const handleProfileSubmit = async (event) => {
        event.preventDefault();

        setProfileError('');
        setProfileSuccess('');

        try {
            setProfileSaving(true);

            const response = await updateProfile({
                username: profileForm.username,
                email: profileForm.email
            });

            const updated = response.data;

            setProfile(updated);
            setProfileForm({
                username: updated.username,
                email: updated.email
            });
            updateUser({
                username: updated.username,
                email: updated.email
            });
            setProfileSuccess('Your profile has been updated.');
        } catch (err) {
            setProfileError(
                err.response?.data?.message ||
                'Unable to update your profile.'
            );
        } finally {
            setProfileSaving(false);
        }
    };

    const handlePasswordChange = (event) => {
        setPasswordForm({
            ...passwordForm,
            [event.target.name]: event.target.value
        });
        setPasswordSuccess('');
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        setPasswordError('');
        setPasswordSuccess('');

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordError('New passwords do not match.');
            return;
        }

        try {
            setPasswordSaving(true);

            await changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword
            });

            setPasswordForm(EMPTY_PASSWORD_FORM);
            setPasswordSuccess('Your password has been changed.');
        } catch (err) {
            setPasswordError(
                err.response?.data?.message ||
                'Unable to change your password.'
            );
        } finally {
            setPasswordSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="profile-page">
                <p>Loading your profile...</p>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="profile-page">
                <div className="message error-message">{loadError}</div>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <div className="profile-header">
                <h1>My Profile</h1>
                <p>Manage your account information and password.</p>
            </div>

            <div className="profile-grid">
                {/* Account information */}
                <section className="profile-card">
                    <h2>Account information</h2>

                    <dl className="profile-meta">
                        <div>
                            <dt>Role</dt>
                            <dd>
                                <span className={`profile-role ${profile.role}`}>
                                    {profile.role === 'admin' ? 'Admin' : 'User'}
                                </span>
                            </dd>
                        </div>
                        <div>
                            <dt>Member since</dt>
                            <dd>{formatDate(profile.created_at)}</dd>
                        </div>
                    </dl>

                    <form onSubmit={handleProfileSubmit}>
                        <div className="form-group">
                            <label htmlFor="profile-username">Username</label>
                            <input
                                id="profile-username"
                                type="text"
                                name="username"
                                value={profileForm.username}
                                onChange={handleProfileChange}
                                minLength={3}
                                maxLength={50}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="profile-email">Email address</label>
                            <input
                                id="profile-email"
                                type="email"
                                name="email"
                                value={profileForm.email}
                                onChange={handleProfileChange}
                                maxLength={100}
                                required
                            />
                        </div>

                        {profileError && (
                            <div className="message error-message">
                                {profileError}
                            </div>
                        )}

                        {profileSuccess && (
                            <div className="message success-message">
                                {profileSuccess}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={profileSaving || !profileChanged}
                        >
                            {profileSaving ? 'Saving...' : 'Save changes'}
                        </button>
                    </form>
                </section>

                {/* Change password */}
                <section className="profile-card">
                    <h2>Change password</h2>

                    <form onSubmit={handlePasswordSubmit}>
                        <div className="form-group">
                            <label htmlFor="current-password">Current password</label>
                            <input
                                id="current-password"
                                type="password"
                                name="currentPassword"
                                autoComplete="current-password"
                                value={passwordForm.currentPassword}
                                onChange={handlePasswordChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="new-password">New password</label>
                            <input
                                id="new-password"
                                type="password"
                                name="newPassword"
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                value={passwordForm.newPassword}
                                onChange={handlePasswordChange}
                                minLength={8}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="confirm-password">Confirm new password</label>
                            <input
                                id="confirm-password"
                                type="password"
                                name="confirmPassword"
                                autoComplete="new-password"
                                value={passwordForm.confirmPassword}
                                onChange={handlePasswordChange}
                                minLength={8}
                                required
                            />
                        </div>

                        {passwordError && (
                            <div className="message error-message">
                                {passwordError}
                            </div>
                        )}

                        {passwordSuccess && (
                            <div className="message success-message">
                                {passwordSuccess}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={passwordSaving}
                        >
                            {passwordSaving ? 'Changing...' : 'Change password'}
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
}

export default Profile;
