
import { useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, dashboard, login, booting } = useAuth();

<<<<<<< HEAD
  const navigate = useNavigate();
  const location = useLocation();

  const [needOrg, setNeedOrg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Wait until the existing login session is restored
  if (booting) {
    return <div className="auth">Checking session...</div>;
  }

  // Already logged-in users go to their assigned dashboard
  if (user) {
    const destination = dashboard || '/';

    return (
      <Navigate
        to={destination}
        replace
      />
    );
  }
=======
  if (user?.role === 'CANDIDATE') return <Navigate to={location.state?.from || '/intern'} replace />
  if (user?.role === 'SUPER_ADMIN') return <Navigate to="/admin" replace />
  if (user?.role === 'ORG_ADMIN') return <Navigate to="/admin/organization" replace />
>>>>>>> 768164a (DID THE SUPER ADMIN DASHBOARD-->FINAL)

  const submit = async (e) => {
    e.preventDefault();

    const form = e.currentTarget;

    const email = form.email.value;
    const password = form.password.value;
    const organizationCode = form.org?.value || '';

    setBusy(true);
    setError('');

    try {
<<<<<<< HEAD
      // Authenticate using backend
      const data = await login(
        email,
        password,
        organizationCode
      );

      // Backend provides the correct dashboard based on DB role
      if (!data.dashboard) {
        throw new Error(
          'No dashboard is configured for your account role.'
        );
      }

      // Navigate to the dashboard returned by backend
      const requestedPath = location.state?.from;

      navigate(
        requestedPath || data.dashboard,
        { replace: true }
      );
=======
      const u = await login(f.email.value, f.password.value, f.org?.value || '')
      if (u.role === 'CANDIDATE') {
        navigate(location.state?.from || '/intern', { replace: true })
      } else if (u.role === 'SUPER_ADMIN') {
        navigate('/admin', { replace: true })
      } else if (u.role === 'ORG_ADMIN') {
        navigate('/admin/organization', { replace: true })
      } else {
        logout()
        setError('This account role does not have a portal yet.')
        setBusy(false)
      }
>>>>>>> 768164a (DID THE SUPER ADMIN DASHBOARD-->FINAL)
    } catch (err) {
      if (err.code === 'ORG_REQUIRED') {
        setNeedOrg(true);
      }

      setError(
        err.message || 'Unable to sign in. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="box">
        <div className="logo">
          <b>I</b> InternCloud
        </div>

        <h2>Welcome Back</h2>

        <p className="sub">
          Sign in to your InternCloud ERP account.
        </p>

        <form onSubmit={submit}>
          {error && (
            <div className="err" role="alert">
              {error}
            </div>
          )}

          <div className="fld">
            <label htmlFor="email">Email</label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="Enter your email"
              required
              autoFocus
            />
          </div>

          <div className="fld">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
          </div>

          {needOrg && (
            <div className="fld">
              <label htmlFor="org">
                Organization Code
              </label>

              <input
                id="org"
                name="org"
                type="text"
                autoComplete="organization"
                placeholder="Enter your organization code"
                required
                autoFocus
              />
            </div>
          )}

          <button
            className="btn btn-p"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
