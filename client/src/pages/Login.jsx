import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  BarChart3,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
<<<<<<< HEAD
  const { user, booting, login, logout } = useAuth()
=======
  const { user, login, logout } = useAuth()

>>>>>>> feature/ankita-mentorship-execution
  const navigate = useNavigate()
  const location = useLocation()

  const [needOrg, setNeedOrg] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)

<<<<<<< HEAD
=======
  // Redirect based on user role
>>>>>>> feature/ankita-mentorship-execution
  const getDashboardPath = (role) => {
    switch (role) {
      case 'CANDIDATE':
        return '/intern'
<<<<<<< HEAD
      case 'MENTOR':
        return '/mentor'
      case 'SUPER_ADMIN':
        return '/admin'
      case 'ORG_ADMIN':
        return '/admin/organization'
      default:
        return null
    }
  }

  if (booting) {
    return (
      <div className="fullpage">
        <div className="spin" aria-label="Loading" />
      </div>
    )
  }

  const dashboardPath = getDashboardPath(user?.role)

  if (dashboardPath) {
    const requestedPath = location.state?.from

    const validPath =
      typeof requestedPath === 'string' &&
      (requestedPath === dashboardPath ||
        requestedPath.startsWith(`${dashboardPath}/`))

    return (
      <Navigate
        to={validPath ? requestedPath : dashboardPath}
        replace
      />
    )
  }

  const submit = async (event) => {
    event.preventDefault()

    const form = event.currentTarget

=======

      case 'MENTOR':
        return '/mentor'

      default:
        return null
    }
  }

  // Already logged-in user
  const dashboardPath = getDashboardPath(user?.role)

  if (dashboardPath) {
    const requestedPath = location.state?.from

    const validPath =
      typeof requestedPath === 'string' &&
      requestedPath.startsWith(dashboardPath + '/')

    return (
      <Navigate
        to={validPath ? requestedPath : dashboardPath}
        replace
      />
    )
  }

  // Login submit
  const submit = async (e) => {
    e.preventDefault()

    const form = e.currentTarget

>>>>>>> feature/ankita-mentorship-execution
    setBusy(true)
    setError('')

    try {
<<<<<<< HEAD
      const authenticatedUser = await login(
        form.elements.namedItem('email')?.value || '',
        form.elements.namedItem('password')?.value || '',
        form.elements.namedItem('org')?.value || '',
        remember
      )

      const destination = getDashboardPath(authenticatedUser?.role)

      if (!destination) {
        await logout()
        setError('This account role does not have access to this portal.')
        return
      }

=======
      // Login using email and password
      const loggedInUser = await login(
        form.email.value.trim(),
        form.password.value,
        form.org?.value || ''
      )

      const dashboard = getDashboardPath(loggedInUser.role)

      // Check user role
      if (!dashboard) {
        await logout()
        setError(
          'This account does not have access to this portal.'
        )
        setBusy(false)
        return
      }

      // Navigate according to role
>>>>>>> feature/ankita-mentorship-execution
      const requestedPath = location.state?.from

      const validPath =
        typeof requestedPath === 'string' &&
<<<<<<< HEAD
        (requestedPath === destination ||
          requestedPath.startsWith(`${destination}/`))

      navigate(
        validPath ? requestedPath : destination,
        { replace: true }
      )
=======
        requestedPath.startsWith(dashboard + '/')

      navigate(
        validPath ? requestedPath : dashboard,
        { replace: true }
      )

>>>>>>> feature/ankita-mentorship-execution
    } catch (err) {
      if (err.code === 'ORG_REQUIRED') {
        setNeedOrg(true)
      }

<<<<<<< HEAD
      setError(err.message || 'Unable to sign in. Please try again.')
    } finally {
=======
      setError(err.message || 'Login failed. Please try again.')
>>>>>>> feature/ankita-mentorship-execution
      setBusy(false)
    }
  }

  return (
<<<<<<< HEAD
    <main className="login-shell">
      <section
        className="login-visual"
        aria-label="InternCloud platform overview"
      >
        <div className="login-brand">
          <span><Building2 size={23} /></span>
          <div>
            <strong>INTERN CLOUD</strong>
            <small>Internship Management ERP</small>
          </div>
        </div>

        <div className="login-visual-content">
          <div className="login-kicker">
            <span />
            Internship management platform
          </div>

          <h1>
            Internship operations,
            <br />
            <em>organized.</em>
          </h1>

          <p>
            One secure workspace for organization management, intern
            activity, evaluations, and operational reporting.
          </p>

          <div className="login-preview" aria-label="Workspace capabilities">
            <div className="login-preview-head">
              <div>
                <span>Workspace overview</span>
                <strong>Platform services</strong>
              </div>
              <small><i /> System operational</small>
            </div>

            <div className="login-preview-row">
              <span className="login-preview-icon">
                <Building2 size={17} />
              </span>
              <div>
                <strong>Organization control</strong>
                <small>Teams, access, and account status</small>
              </div>
              <CheckCircle2 size={15} />
            </div>

            <div className="login-preview-row">
              <span className="login-preview-icon">
                <GraduationCap size={17} />
              </span>
              <div>
                <strong>Internship lifecycle</strong>
                <small>Assignments, attendance, and reviews</small>
              </div>
              <CheckCircle2 size={15} />
            </div>

            <div className="login-preview-row">
              <span className="login-preview-icon">
                <BarChart3 size={17} />
              </span>
              <div>
                <strong>Platform reporting</strong>
                <small>Roles, activity, and audit records</small>
              </div>
              <CheckCircle2 size={15} />
            </div>
          </div>
        </div>

        <div className="login-trust">
          <ShieldCheck size={16} />
          <span>Protected workspace access</span>
          <i />
          <CheckCircle2 size={15} />
          <span>Verified accounts</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <Link className="login-back" to="/">
            <ArrowLeft size={15} />
            Back to homepage
          </Link>

          <div className="login-mobile-brand">
            <span><Building2 size={20} /></span>
            <strong>INTERN CLOUD</strong>
          </div>

          <div className="login-card-head">
            <span className="login-head-icon">
              <ShieldCheck size={19} />
            </span>
            <div>
              <h2>Welcome back</h2>
              <p>Sign in to continue to your dashboard</p>
            </div>
          </div>

          <form className="login-form" onSubmit={submit}>
            {error && (
              <div className="login-error" role="alert">
                <span>!</span>
                <p>{error}</p>
              </div>
            )}

            <div className="login-fld">
              <label htmlFor="email">Email or student ID</label>
              <div className="login-input">
                <Mail size={18} />
                <input
                  id="email"
                  name="email"
                  type="text"
                  autoComplete="username"
                  placeholder="name@organization.com or student ID"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="login-fld">
              <div className="login-label-row">
                <label htmlFor="password">Password</label>
                <a href="mailto:support@interncloud.local?subject=Password recovery">
                  Forgot password?
                </a>
              </div>

              <div className="login-input">
                <LockKeyhole size={18} />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>

            {needOrg && (
              <div className="login-fld login-org-fld">
                <label htmlFor="org">Organization code</label>
                <div className="login-input">
                  <Building2 size={18} />
                  <input
                    id="org"
                    name="org"
                    autoComplete="organization"
                    placeholder="e.g. SQI"
                    required
                  />
                </div>
              </div>
            )}

            <label className="login-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <span><CheckCircle2 size={14} /></span>
              Remember this device
            </label>

            <button
              className="login-submit"
              type="submit"
              disabled={busy}
            >
              {busy ? (
                <>
                  <span className="login-spinner" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="login-card-footer">
            <ShieldCheck size={15} />
            <span>Secure role-based access</span>
            <span className="login-footer-dot" />
            <span>Super Admin · Admin · Intern · Mentor</span>
          </div>
        </div>
      </section>
    </main>
=======
    <div className="auth">
      <div className="box">

        <div className="logo">
          <b>I</b> InternCloud
        </div>

        <h2>Sign in to InternCloud</h2>

        <p className="sub">
          Login using your registered email and password.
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
              placeholder="Enter your email"
              autoComplete="username"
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
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>

          {needOrg && (
            <div className="fld">
              <label htmlFor="org">
                Organization code
              </label>

              <input
                id="org"
                name="org"
                placeholder="e.g. SQI"
                required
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
>>>>>>> feature/ankita-mentorship-execution
  )
}