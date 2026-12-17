import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, login, logout } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  const [needOrg, setNeedOrg] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Redirect based on user role
  const getDashboardPath = (role) => {
    switch (role) {
      case 'CANDIDATE':
        return '/intern'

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

    setBusy(true)
    setError('')

    try {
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
      const requestedPath = location.state?.from

      const validPath =
        typeof requestedPath === 'string' &&
        requestedPath.startsWith(dashboard + '/')

      navigate(
        validPath ? requestedPath : dashboard,
        { replace: true }
      )

    } catch (err) {
      if (err.code === 'ORG_REQUIRED') {
        setNeedOrg(true)
      }

      setError(err.message || 'Login failed. Please try again.')
      setBusy(false)
    }
  }

  return (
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
  )
}