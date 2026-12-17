import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import Modal from '../components/Modal'

const VIEWS = [
  ['/mentor', 'Dashboard', 'home', true],
  ['/mentor/interns', 'My Interns', 'id'],
  ['/mentor/assign-tasks', 'Assign Tasks', 'task'],
  ['/mentor/reviews', 'Review Submissions', 'score'],
  ['/mentor/attendance', 'Attendance', 'cal'],
  ['/mentor/performance', 'Performance', 'score'],
]

function Shell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const [sideOpen, setSideOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)

  useEffect(() => {
    setSideOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  const confirmLogout = async () => {
    await logout()
    navigate('/signed-out', { replace: true })
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className={`side ${sideOpen ? 'open' : ''}`}>

        <div className="logo">
          <b>I</b>
          InternCloud
        </div>

        <small>Menu</small>

        <div id="nav">
          {VIEWS.map(([to, label, icon, end]) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `nav ${isActive ? 'on' : ''}`
              }
            >
              <Icon name={icon} />
              {label}
            </NavLink>
          ))}
        </div>

        <div className="help">
          <b>Need help?</b>
          Contact your organization or support team for assistance.
        </div>

      </aside>

      <div
        className={`scrim ${sideOpen ? 'on' : ''}`}
        onClick={() => setSideOpen(false)}
      />

      {/* Main */}
      <div className="main">

        {/* Top Navbar */}
        <header className="top">

          <button
            className="burger"
            aria-label="Open menu"
            onClick={() => setSideOpen(true)}
          >
            <Icon name="menu" />
          </button>

          <div className="av">
            <Avatar
              photo={user?.photo}
              name={user?.fullName || 'Mentor'}
            />
          </div>

          <div className="who">
            <h1>{user?.fullName || 'Mentor'}</h1>
            <span>{user?.email || 'Mentor Account'}</span>
          </div>

          <div className="chips">
            <div className="chip">
              <em>Role</em>
              Mentor
            </div>

            <div className="chip">
              <em>Portal</em>
              InternCloud
            </div>
          </div>

          <button
            className="btn btn-d"
            onClick={() => setLogoutOpen(true)}
          >
            <Icon name="out" />
            <span>Logout</span>
          </button>

        </header>

        <main className="content">
          <Outlet />
        </main>

      </div>

      {/* Logout Confirmation */}
      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
      >
        <h2>Log out?</h2>

        <p className="sub">
          You’ll need to sign in again to access your dashboard.
        </p>

        <div className="acts">

          <button
            className="btn btn-g"
            onClick={() => setLogoutOpen(false)}
          >
            Stay signed in
          </button>

          <button
            className="btn btn-p"
            onClick={confirmLogout}
          >
            Log out
          </button>

        </div>
      </Modal>

    </div>
  )
}

export default function MentorLayout() {
  return <Shell />
}