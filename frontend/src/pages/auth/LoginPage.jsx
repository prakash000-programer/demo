import { useRef, useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Alert, Button, Input, LoadingIndicator } from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { isAuthOperationConfigured } from '../../services';
import { getDashboardRouteForRole, validateLoginForm } from '../../utils/authHelpers';
import { ROLES, ROUTES } from '../../utils/constants';
import './auth.css';

export function LoginPage() {
  const {
    isAuthenticated,
    isInitializing,
    role,
    login,
    enterPreviewMode,
    authError,
    sessionExpired,
    clearAuthError,
    clearSessionExpired,
  } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  if (isInitializing) {
    return (
      <main className="auth-page">
        <LoadingIndicator label="Checking active session..." />
      </main>
    );
  }

  // Redirect already-authenticated users to their backend-assigned dashboard.
  if (isAuthenticated) {
    const targetRoute = getDashboardRouteForRole(role);
    return (
      <Navigate
        to={targetRoute || ROUTES.UNAUTHORIZED}
        replace
        state={targetRoute ? undefined : { reason: 'UNSUPPORTED_ROLE' }}
      />
    );
  }

  const isLoginConfigured = isAuthOperationConfigured('login');

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Guard against duplicate submissions while a request is in flight.
    if (submittingRef.current) return;

    const errors = validateLoginForm({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    clearSessionExpired();

    try {
      const authenticatedUser = await login({
        email: email.trim(),
        password,
      });
      const dashboardRoute = getDashboardRouteForRole(authenticatedUser?.role);
      navigate(dashboardRoute || ROUTES.UNAUTHORIZED, {
        replace: true,
        state: dashboardRoute ? undefined : { reason: 'UNSUPPORTED_ROLE' },
      });
    } catch {
      // Sanitized error message is surfaced via AuthContext.authError.
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handlePreview = (previewRole) => {
    enterPreviewMode(previewRole);
    navigate(getDashboardRouteForRole(previewRole), { replace: true });
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-heading">
        <div className="auth-brand-row">
          <span className="auth-brand-mark" aria-hidden="true">
            PD
          </span>
          <div>
            <div className="auth-brand-title">PrepDeploy</div>
            <div className="auth-brand-subtitle">
              AI-Powered Prep &amp; Deploy Portal
            </div>
          </div>
        </div>

        <h1 id="login-heading" className="auth-heading">
          Sign in
        </h1>
        <p className="auth-subtext">
          Enter your credentials to access your assigned workspace.
        </p>

        {!isLoginConfigured && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert variant="info" title="Backend auth pending">
              Set <code>VITE_API_BASE_URL</code> and <code>VITE_AUTH_LOGIN_PATH</code> once
              the backend authentication contract is provided. No fake login is enabled.
            </Alert>
          </div>
        )}

        {sessionExpired && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert
              variant="warning"
              title="Session expired"
              onClose={clearSessionExpired}
            >
              Please sign in again to continue.
            </Alert>
          </div>
        )}

        {authError && !sessionExpired && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert
              variant="error"
              title="Unable to sign in"
              onClose={clearAuthError}
            >
              {authError}
            </Alert>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <Input
            label="Work Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="name@company.com"
            leftIcon={<Mail size={16} />}
            value={email}
            error={fieldErrors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
              if (authError) clearAuthError();
            }}
            required
          />

          <div className="password-field-container">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              leftIcon={<Lock size={16} />}
              value={password}
              error={fieldErrors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
                if (authError) clearAuthError();
              }}
              required
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <Button type="submit" fullWidth isLoading={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div
          style={{
            marginTop: 'var(--space-5)',
            paddingTop: 'var(--space-4)',
            borderTop: '1px solid var(--color-border)',
          }}
        >
          <p
            style={{
              margin: '0 0 var(--space-2)',
              fontSize: 'var(--font-size-xs)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-text-secondary)',
            }}
          >
            Preview application without login (UI preview only — no backend session):
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePreview(ROLES.ADMIN)}
            >
              View Admin
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePreview(ROLES.ASSOCIATE)}
            >
              View Associate
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePreview(ROLES.TRAINER)}
            >
              View Trainer
            </Button>
          </div>
        </div>

        <div className="auth-footer-meta">
          <span>Role access is enforced by the server.</span>
          <Link to={ROUTES.DESIGN_SYSTEM}>UI Design System</Link>
        </div>
      </section>
    </main>
  );
}
