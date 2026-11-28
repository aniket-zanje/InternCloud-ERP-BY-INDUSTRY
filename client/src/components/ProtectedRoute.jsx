
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRoles = ['CANDIDATE'] }) {
  const { user, booting, logout } = useAuth()
  const location = useLocation()

  // Wait until the existing session is restored
  if (booting) {
    return (
      <div className="fullpage">
        <div className="spin" aria-label="Loading" />
      </div>
    )
  }

<<<<<<< HEAD
  // Redirect users who are not logged in
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  // Allow only INTERN accounts
  if (user.role !== 'INTERN') {
    return (
      <div className="fullpage">
        <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
          <h3>Intern accounts only</h3>

          <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>
            This is the intern dashboard. Your account (
            {String(user.role || 'UNKNOWN').replace('_', ' ').toLowerCase()}
            ) will get its own dashboard.
=======
  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="fullpage">
        <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
          <h3>Access denied</h3>
          <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>
            Your account does not have permission to open this dashboard.
>>>>>>> 768164a (DID THE SUPER ADMIN DASHBOARD-->FINAL)
          </p>

          <button className="btn btn-p" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    )
  }

  // Authorized INTERN account
  return children
}
