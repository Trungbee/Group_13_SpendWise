import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';

const RESEND_SECONDS = 60;

function ForgotPassword() {
    const navigate = useNavigate();
    const location = useLocation();

    // 'email' = ask for a code, 'reset' = enter the code and a new password,
    // 'done' = password changed
    const [step, setStep] = useState('email');

    // Login passes along the email already typed there
    const [email, setEmail] = useState(location.state?.email || '');
    const [code, setCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [cooldown, setCooldown] = useState(0);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    // Count down the "resend code" wait
    useEffect(() => {
        if (cooldown <= 0) {
            return undefined;
        }

        const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);

        return () => clearTimeout(timer);
    }, [cooldown]);

    const requestCode = async () => {
        setError('');
        setSuccess('');

        try {
            setLoading(true);

            const response = await api.post('/auth/forgot-password', { email });

            setCode('');
            setCooldown(RESEND_SECONDS);
            setSuccess(response.data.message);
            setStep('reset');

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not send the code. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleRequest = (event) => {
        event.preventDefault();
        requestCode();
    };

    const handleReset = async (event) => {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        try {
            setLoading(true);

            await api.post('/auth/reset-password', { email, code, newPassword });

            setStep('done');

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not reset the password. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChangeEmail = () => {
        setStep('email');
        setCode('');
        setError('');
        setSuccess('');
    };

    const messages = (
        <>
            {error && (
                <div className="message error-message" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="message success-message" role="status">
                    {success}
                </div>
            )}
        </>
    );

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-brand">
                    <h1>SpendWise</h1>
                    <p>Take control of your money.</p>
                </div>

                {step === 'email' && (
                    <>
                        <div className="auth-heading">
                            <h2>Forgot your password?</h2>
                            <p>Enter your email and we will send you a 6-digit code.</p>
                        </div>

                        <form onSubmit={handleRequest}>
                            <div className="form-group">
                                <label htmlFor="reset-email">Email address</label>
                                <input
                                    id="reset-email"
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    required
                                />
                            </div>

                            {messages}

                            <button
                                type="submit"
                                className="auth-button"
                                disabled={loading}
                            >
                                {loading ? 'Sending...' : 'Send code'}
                            </button>
                        </form>
                    </>
                )}

                {step === 'reset' && (
                    <>
                        <div className="auth-heading">
                            <h2>Reset your password</h2>
                            <p>Enter the code for {email} and choose a new password.</p>
                        </div>

                        <form onSubmit={handleReset}>
                            <div className="form-group">
                                <label htmlFor="reset-code">Reset code</label>
                                <input
                                    id="reset-code"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    name="code"
                                    placeholder="123456"
                                    value={code}
                                    onChange={(event) =>
                                        setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="reset-password">New password</label>
                                <input
                                    id="reset-password"
                                    type="password"
                                    name="newPassword"
                                    autoComplete="new-password"
                                    placeholder="At least 8 characters"
                                    value={newPassword}
                                    onChange={(event) => setNewPassword(event.target.value)}
                                    minLength={8}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="reset-confirm">Confirm new password</label>
                                <input
                                    id="reset-confirm"
                                    type="password"
                                    name="confirmPassword"
                                    autoComplete="new-password"
                                    placeholder="Enter your new password again"
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    required
                                />
                            </div>

                            {messages}

                            <button
                                type="submit"
                                className="auth-button"
                                disabled={loading || code.length !== 6}
                            >
                                {loading ? 'Please wait...' : 'Reset password'}
                            </button>
                        </form>

                        <p className="auth-footer">
                            Didn't get the code?{' '}
                            <button
                                type="button"
                                className="link-button"
                                onClick={requestCode}
                                disabled={loading || cooldown > 0}
                            >
                                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                            </button>
                        </p>

                        <p className="auth-footer">
                            <button
                                type="button"
                                className="link-button"
                                onClick={handleChangeEmail}
                            >
                                Use a different email
                            </button>
                        </p>
                    </>
                )}

                {step === 'done' && (
                    <>
                        <div className="auth-heading">
                            <h2>Password changed</h2>
                            <p role="status">You can now log in with your new password.</p>
                        </div>

                        <button
                            type="button"
                            className="auth-button"
                            onClick={() => navigate('/login')}
                        >
                            Go to login
                        </button>
                    </>
                )}

                {step !== 'done' && (
                    <p className="auth-footer">
                        <Link to="/login">Back to login</Link>
                    </p>
                )}
            </div>
        </div>
    );
}

export default ForgotPassword;
