import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, booting, logout } = useAuth()
  const location = useLocation()

  if (booting) {
    return (
      <div className="fullpage">
        <div className="spin" aria-label="Loading" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  // If allowedRoles is provided, enforce it.
  // If not provided, allow any authenticated user.
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const role = String(user.role || '').toUpperCase()

    if (!allowedRoles.map((r) => String(r).toUpperCase()).includes(role)) {
      return (
        <div className="fullpage">
          <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
            <h3>Access denied</h3>
            <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>
              This dashboard is not available for your account ({String(user.role || '').replace('_', ' ').toLowerCase()}).
            </p>
            <button className="btn btn-p" onClick={logout}>Sign out</button>
          </div>
        </div>
      )
    }
  }

  return children
}