
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRoles = ['CANDIDATE'] }) {
  const { user, booting, logout } = useAuth()
  const location = useLocation()

  if (booting) return <div className="fullpage"><div className="spin" aria-label="Loading" /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="fullpage">
        <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
          <h3>Access denied</h3>
          <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>
            Your account does not have permission to open this dashboard.
          </p>
          <button className="btn btn-p" onClick={logout}>Sign out</button>
        </div>
      </div>
    )
  }
}
export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, booting } = useAuth()
  const location = useLocation()

  if (booting) {
    return (
      <div className="fullpage">
        <div className="spin" aria-label="Loading" />
      </div>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    const dashboard =
      user.role === 'MENTOR'
        ? '/mentor'
        : user.role === 'CANDIDATE'
          ? '/intern'
          : '/login'

    return <Navigate to={dashboard} replace />
  }
  return children
}
