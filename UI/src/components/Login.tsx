// src/components/Login.tsx
import React, { useState } from 'react';
import '../index.css';
import './Login.css';
import LockIcon from '@mui/icons-material/Lock';
import MailIcon from '@mui/icons-material/Mail';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import config from '../config';

// redux
import { useDispatch } from 'react-redux';
import { setToken, setAuthorizedUser } from '../store/userSlice';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // --- Auth POST response (from /authenticate)
  interface AuthResponse {
    id: string | null;
    userName: string;
    password: string;
    role: string | null;
    token: string;
    apiVersion: number;
    userId: string;
    roleId: string;
  }

  // --- Authorize GET response (from /authorizeUserRequest/<email>)
  interface AuthorizeApi {
    userId: number;
    userName: string;
    email: string;
    roleName: string;
    roleId: number;
    isRecordDeleted: boolean;
    gender: string;
    phoneNo: string;
    customMenuDTOs: Array<{
      menu: string;
      menuOrder: number;
      url: string;
      privileges: Array<'VIEW' | 'CREATE' | 'EDIT' | string>;
    }>;
    message: string | null;
    hospitalId: number;
    tenantName: string;
    appVersion?: string;
  }

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      // 1) login
      const auth = await axios.post<AuthResponse>(
        `${config.gatewayURL}/authenticate`,
        { userName, password }
      );

      const token = auth?.data?.token;
      if (!token) {
        setError('Invalid password! Retry or click forgot password');
        return;
      }

      // keep local storage (if your AuthGuard relies on it)
      localStorage.setItem('token', token);
      localStorage.setItem('userName', userName);
      // NOTE: storing plaintext password is unsafe; keep only if you absolutely need it.
      localStorage.setItem('password', password);

      // put token into Redux
      dispatch(setToken(token));

      // 2) authorize -> menus/privileges/tenant
      const { data: authorize } = await axios.get<AuthorizeApi>(
        `${config.appURL}/curable/authorizeUserRequest/${encodeURIComponent(userName)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log(authorize, 'authorize');

      const apiAppVersion = authorize?.appVersion;
      if (apiAppVersion && config.version && apiAppVersion !== config.version) {
        setError(`App version mismatch. Server: ${apiAppVersion}, UI: ${config.version}. Refreshing...`);
        setTimeout(() => {
          window.location.reload();
        }, 1500);
        return;
      }

      // seed Redux (this also injects "Modify Patient Information")
      dispatch(setAuthorizedUser(authorize));

      // mirror a few legacy values if you still read them elsewhere
      localStorage.setItem('hospitalId', String(authorize.hospitalId ?? ''));
      localStorage.setItem('tenantName', authorize.tenantName ?? '');
      localStorage.setItem('userId', String(authorize.userId ?? ''));
      localStorage.setItem('roleId', String(authorize.roleId ?? ''));

      // 3) go to home
      navigate('/responsive-cancer-institute');
    } catch (err: any) {
      console.error('Error during login or authorization:', err);
      const message =
        err?.response?.data?.error || err?.message || String(err) || 'Login failed. Please try again.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setSuccessMessage('');

    if (!userName.trim()) {
      setError('Please enter your email ID.');
      return;
    }
    if (!newPassword) {
      setError('Please enter a new password.');
      return;
    }
    if (confirmPassword !== newPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const resp = await axios.post(`${config.gatewayURL}/forgotPassword`, {
        userName,
        password: newPassword,
      });

      if (resp.status === 200 || resp.status === 201) {
        setNewPassword('');
        setConfirmPassword('');
        setPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        setSuccessMessage('Password reset successful. Please log in with your new password.');
        setIsForgotPassword(false);
      } else {
        setError('Password reset failed. Please try again.');
      }
    } catch (err: any) {
      console.error('Error during password reset:', err);
      setError(err?.response?.data?.error || 'An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenForgotPassword = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setIsForgotPassword(true);
  };

  const handleBackToLogin = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setIsForgotPassword(false);
  };

  return (
    <div className={`login-container ${isForgotPassword ? 'is-recovery' : 'is-login'}`}>
      {/* Soft pastel bottom wave decoration for Web view */}
      <svg
        className="login-web-bg-waves"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,210 C320,285 680,145 1040,195 C1240,222 1365,165 1440,120 L1440,320 L0,320 Z"
          fill="#FCE5F1"
          opacity="0.7"
        />
        <path
          d="M0,255 C380,310 810,195 1180,235 C1310,248 1390,220 1440,190 L1440,320 L0,320 Z"
          fill="#F9D8EA"
          opacity="0.65"
        />
      </svg>

      <div className="login-web-shell">
        {/* Left Hero Column (Web >= 992px) */}
        <section className="login-hero-panel" aria-label="Curable Screening Overview">
          <div className="login-hero-brand">
            <img
              src="/assets/Curable - logo.png"
              alt="Curable"
              className="login-hero-brand-logo"
            />
            <span className="login-hero-brand-name">Curable</span>
          </div>

          {isForgotPassword ? (
            <>
              <h1 className="login-hero-title">
                Secure account
                
                recovery
              </h1>
              <p className="login-hero-subtitle">
                Reset your password to regain access to the
                <br />
                Curable Screening App.
              </p>
              <div className="login-hero-illustration">
                <img
                  src="/assets/login-recovery-illustration.png"
                  alt=""
                  className="login-hero-img"
                  aria-hidden="true"
                />
              </div>
            </>
          ) : (
            <>
              <h1 className="login-hero-title">
                Screening Management
              </h1>
              <p className="login-hero-subtitle login-hero-tags" aria-label="Screening workflow stages">
                <span>Screening</span>
                <span className="login-hero-dot" aria-hidden="true">&bull;</span>
                <span>Registration</span>
                <span className="login-hero-dot" aria-hidden="true">&bull;</span>
                <span>Evaluation</span>
                <span className="login-hero-dot" aria-hidden="true">&bull;</span>
                <span>Follow-up</span>
              </p>
              <div className="login-hero-illustration">
                <img
                  src="/assets/login-checklist-illustration.png"
                  alt=""
                  className="login-hero-img"
                  aria-hidden="true"
                />
              </div>
            </>
          )}
        </section>

        {/* Right Auth Card (Web) / Centered Container (Mobile) */}
        <main className="login-card">
          <div className="login-card-header">
            <img src="/assets/screeninglogo.png" alt="Logo" className="logo" />
            <h2 className="login-app-title">
              <span className="login-title-web">Screening App</span>
              <span className="login-title-mobile">Screening &amp; Management</span>
            </h2>
            <h3 className="login-mode-title">
              {isForgotPassword ? (
                <>
                  <span className="login-title-web">Reset your password</span>
                  <span className="login-title-mobile">Reset Password</span>
                </>
              ) : (
                'Login'
              )}
            </h3>
          </div>

          <div className="login-card-body">
            <form
              className="login-form"
              onSubmit={isForgotPassword ? handleForgotPassword : handleSignIn}
            >
            {!isForgotPassword && successMessage && (
              <div className="login-success-box" role="status" aria-live="polite">
                <CheckCircleOutlineIcon className="login-success-icon" fontSize="small" />
                <p className="success-message">{successMessage}</p>
                <button
                  type="button"
                  className="login-success-close"
                  onClick={() => setSuccessMessage('')}
                  aria-label="Dismiss success message"
                >
                  <CloseIcon fontSize="inherit" />
                </button>
              </div>
            )}

            <div className="input-group">
              <label htmlFor="email" className="input-label">
                Email ID
              </label>
              <div className="input-wrapper">
                <MailIcon className="input-icon" />
                <input
                  type="text"
                  id="email"
                  className="input-field"
                  placeholder="Enter your email ID"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            {isForgotPassword ? (
              <>
                <div className="input-group">
                  <label htmlFor="new-password" className="input-label">
                    New Password
                  </label>
                  <div className="input-wrapper">
                    <LockIcon className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="new-password"
                      className="input-field has-toggle"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-toggle-icon"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </button>
                  </div>
                </div>

                <div className="input-group">
                  <label htmlFor="confirm-new-password" className="input-label">
                    Confirm New Password
                  </label>
                  <div className="input-wrapper">
                    <LockIcon className="input-icon" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirm-new-password"
                      className="input-field has-toggle"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-toggle-icon"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="login-error-box" role="alert">
                    <p className="error-message">{error}</p>
                  </div>
                )}

                <button type="submit" className="sign-in-button" disabled={isSubmitting}>
                  {isSubmitting ? 'Resetting...' : 'Reset Password'}
                </button>

                <button type="button" onClick={handleBackToLogin} className="login-back-link">
                  <ArrowBackIcon className="login-back-icon" fontSize="small" />
                  <span>Back to Login</span>
                </button>
              </>
            ) : (
              <>
                <div className="input-group">
                  <label htmlFor="password" className="input-label">
                    Password
                  </label>
                  <div className="input-wrapper">
                    <LockIcon className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      className="input-field has-toggle"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="password-toggle-icon"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </button>
                  </div>
                </div>

                <div className="login-forgot-row">
                  <button
                    type="button"
                    className="forgot-password"
                    onClick={handleOpenForgotPassword}
                  >
                    Forgot Password?
                  </button>
                </div>

                {error && (
                  <div className="login-error-box" role="alert">
                    <p className="error-message">{error}</p>
                  </div>
                )}

                <button type="submit" className="sign-in-button" disabled={isSubmitting}>
                  {isSubmitting ? 'Signing In...' : 'Sign In'}
                </button>
              </>
            )}
            </form>

            {/* Bottom Illustration (Mobile < 992px) */}
            <div className="login-mobile-illustration" aria-hidden="true">
              <img
                src={
                  isForgotPassword
                    ? '/assets/login-recovery-illustration.png'
                    : '/assets/login-checklist-illustration.png'
                }
                alt=""
                className="login-mobile-illustration-img"
              />
            </div>
          </div>

          <footer className="login-card-footer">
            <div className="login-card-footer-inner">
              <span className="login-footer-text">Powered By</span>
              <span className="login-footer-brand">
                <img
                  src="/assets/Curable - logo.png"
                  alt="Curable Logo"
                  className="login-footer-curable-mark"
                />
                <span className="login-footer-curable-word">Curable</span>
              </span>
              {config.version && <span className="login-footer-version">({config.version})</span>}
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default Login;
