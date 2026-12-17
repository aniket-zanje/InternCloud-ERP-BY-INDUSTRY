import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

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