<<<<<<< HEAD

import { useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, dashboard, login, booting } = useAuth();
=======
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Building2, Mail, LockKeyhole, Eye, EyeOff, ArrowRight, ShieldCheck, Users, GraduationCap, BarChart3, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [needOrg, setNeedOrg] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
>>>>>>> d7548f2 (DONE PROPER SIGN IN & FIXED ALL SUPER ADMIN ISSUES)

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
=======
      const u = await login(f.email.value, f.password.value, f.org?.value || '', remember)
>>>>>>> d7548f2 (DONE PROPER SIGN IN & FIXED ALL SUPER ADMIN ISSUES)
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
<<<<<<< HEAD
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
=======
    <main className="login-shell">
      <section className="login-visual" aria-label="InternCloud platform overview">
        <div className="login-brand"><span><Building2 size={23} /></span><div><strong>INTERN CLOUD</strong><small>Internship Management ERP</small></div></div>
        <div className="login-visual-content">
          <div className="login-kicker"><span /> Internship management platform</div>
          <h1>Internship operations,<br /><em>organized.</em></h1>
          <p>One secure workspace for organization management, intern activity, evaluations, and operational reporting.</p>
          <div className="login-preview" aria-label="Workspace capabilities">
            <div className="login-preview-head">
              <div><span>Workspace overview</span><strong>Platform services</strong></div>
              <small><i /> System operational</small>
            </div>
            <div className="login-preview-row"><span className="login-preview-icon"><Building2 size={17} /></span><div><strong>Organization control</strong><small>Teams, access, and account status</small></div><CheckCircle2 size={15} /></div>
            <div className="login-preview-row"><span className="login-preview-icon"><GraduationCap size={17} /></span><div><strong>Internship lifecycle</strong><small>Assignments, attendance, and reviews</small></div><CheckCircle2 size={15} /></div>
            <div className="login-preview-row"><span className="login-preview-icon"><BarChart3 size={17} /></span><div><strong>Platform reporting</strong><small>Roles, activity, and audit records</small></div><CheckCircle2 size={15} /></div>
          </div>
        </div>
        <div className="login-trust"><ShieldCheck size={16} /><span>Protected workspace access</span><i /><CheckCircle2 size={15} /><span>Verified accounts</span></div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-mobile-brand"><span><Building2 size={20} /></span><strong>INTERN CLOUD</strong></div>
          <div className="login-card-head">
            <span className="login-head-icon"><ShieldCheck size={19} /></span>
            <div><h2>Welcome back</h2><p>Sign in to continue to your dashboard</p></div>
          </div>

          <form className="login-form" onSubmit={submit}>
            {error && <div className="login-error" role="alert"><span>!</span><p>{error}</p></div>}

            <div className="login-fld">
              <label htmlFor="email">Work email</label>
              <div className="login-input"><Mail size={18} /><input id="email" name="email" type="email" autoComplete="username" placeholder="name@organization.com" required autoFocus /></div>
            </div>

            <div className="login-fld">
              <div className="login-label-row"><label htmlFor="password">Password</label><a href="mailto:support@interncloud.local?subject=Password recovery">Forgot password?</a></div>
              <div className="login-input"><LockKeyhole size={18} /><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            </div>

            {needOrg && (
              <div className="login-fld login-org-fld">
                <label htmlFor="org">Organization code</label>
                <div className="login-input"><Building2 size={18} /><input id="org" name="org" autoComplete="organization" placeholder="e.g. SQI" required /></div>
              </div>
            )}

            <label className="login-remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /><span><CheckCircle2 size={14} /></span>Remember this device</label>

            <button className="login-submit" type="submit" disabled={busy}>{busy ? <><span className="login-spinner" /> Signing in...</> : <>Sign in <ArrowRight size={18} /></>}</button>
          </form>

          <div className="login-card-footer"><ShieldCheck size={15} /><span>Secure role-based access</span><span className="login-footer-dot" /><span>Super Admin · Admin · Intern</span></div>
        </div>
      </section>
    </main>
  )
>>>>>>> d7548f2 (DONE PROPER SIGN IN & FIXED ALL SUPER ADMIN ISSUES)
}
