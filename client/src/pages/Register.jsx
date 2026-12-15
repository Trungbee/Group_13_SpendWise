import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    // 'details' = sign up form, 'verify' = enter the emailed code
    const [step, setStep] = useState('details');
    const [code, setCode] = useState('');
    const [cooldown, setCooldown] = useState(0);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value
        });
    };

    // Count down the "resend code" wait
    useEffect(() => {
        if (cooldown <= 0) {
            return undefined;
        }

        const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);

        return () => clearTimeout(timer);
    }, [cooldown]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        if (formData.password.length < 8) {
            setError('Password must contain at least 8 characters.');
            return;
        }

        try {
            setLoading(true);

            await api.post('/auth/register', {
                username: formData.username,
                email: formData.email,
                password: formData.password
            });

            setStep('verify');
            setCooldown(60);
            setSuccess(`We sent a 6-digit code to ${formData.email}.`);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Registration failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (event) => {
        event.preventDefault();

        setError('');
        setSuccess('');

        try {
            setLoading(true);

            await api.post('/auth/verify-email', {
                email: formData.email,
                code: code.trim()
            });

            setSuccess('Email verified! Redirecting to login...');

            setTimeout(() => {
                navigate('/login');
            }, 1500);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Verification failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setError('');
        setSuccess('');

        try {
            setLoading(true);

            await api.post('/auth/resend-code', { email: formData.email });

            setCode('');
            setCooldown(60);
            setSuccess('A new code has been sent to your email.');

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not resend the code. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        setStep('details');
        setCode('');
        setError('');
        setSuccess('');
    };

    if (step === 'verify') {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <div className="auth-brand">
                        <h1>SpendWise</h1>
                        <p>Take control of your money.</p>
                    </div>

                    <div className="auth-heading">
                        <h2>Verify your email</h2>
                        <p>Enter the 6-digit code we sent to {formData.email}.</p>
                    </div>

                    <form onSubmit={handleVerify}>
                        <div className="form-group">
                            <label>Verification code</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                name="code"
                                placeholder="123456"
                                value={code}
                                onChange={(event) =>
                                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                                }
                                maxLength={6}
                                required
                            />
                        </div>

                        {error && (
                            <div className="message error-message">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="message success-message">
                                {success}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading || code.length !== 6}
                        >
                            {loading ? 'Verifying...' : 'Verify and create account'}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Didn't get the code?{' '}
                        <button
                            type="button"
                            className="link-button"
                            onClick={handleResend}
                            disabled={loading || cooldown > 0}
                        >
                            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                        </button>
                    </p>

                    <p className="auth-footer">
                        <button
                            type="button"
                            className="link-button"
                            onClick={handleBack}
                        >
                            Back to sign up
                        </button>
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-brand">
                    <h1>SpendWise</h1>
                    <p>Take control of your money.</p>
                </div>

                <div className="auth-heading">
                    <h2>Create an account</h2>
                    <p>Start managing your finances today.</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Username</label>
                        <input
                            type="text"
                            name="username"
                            placeholder="Enter your username"
                            value={formData.username}
                            onChange={handleChange}
                            minLength={3}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Email address</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            placeholder="At least 8 characters"
                            value={formData.password}
                            onChange={handleChange}
                            minLength={8}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Confirm password</label>
                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Enter your password again"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {error && (
                        <div className="message error-message">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="message success-message">
                            {success}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? 'Creating account...' : 'Create account'}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account?{' '}
                    <Link to="/login">Log in</Link>
                </p>
            </div>
        </div>
    );
}

export default Register;