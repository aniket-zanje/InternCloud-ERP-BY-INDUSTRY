import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Building2, LayoutDashboard, Users, BarChart3, Settings,
  ScrollText, Menu, Search, Bell, ChevronDown, LogOut
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import { api } from '../api/client'

const NAV = [
  ['/admin', 'Dashboard', LayoutDashboard, true],
  ['/admin/organizations', 'Organizations', Building2],
  ['/admin/users', 'Platform Users', Users],
  ['/admin/reports', 'Reports & Analytics', BarChart3],
  ['/admin/settings', 'Settings', Settings],
  ['/admin/audit', 'Audit Logs', ScrollText]
]

export default function SuperAdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [searchResults, setSearchResults] = useState({ organizations: [], users: [] })
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [organizationsOpen, setOrganizationsOpen] = useState(true)

  useEffect(() => {
    api.get('/admin/notifications').then(({ notifications }) => setNotifications(notifications)).catch(() => setNotifications([]))
  }, [])

  useEffect(() => {
    if (!searchText.trim()) {
      setSearchResults({ organizations: [], users: [] })
      setSearchOpen(false)
      return
    }
    const timer = window.setTimeout(async () => {
      try {
        const [organizations, users] = await Promise.all([
          api.get(`/admin/organizations?search=${encodeURIComponent(searchText.trim())}`),
          api.get('/admin/users')
        ])
        const lower = searchText.trim().toLowerCase()
        setSearchResults({
          organizations: organizations.organizations.slice(0, 5),
          users: users.users.filter((item) => `${item.fullName} ${item.email}`.toLowerCase().includes(lower)).slice(0, 5)
        })
        setSearchOpen(true)
      } catch {
        setSearchResults({ organizations: [], users: [] })
      }
    }, 220)
    return () => window.clearTimeout(timer)
  }, [searchText])

  useEffect(() => {
    setDrawerOpen(false)
    if (pathname.startsWith('/admin/organizations') || pathname === '/admin/organization') setOrganizationsOpen(true)
    window.scrollTo(0, 0)
  }, [pathname])

  const confirmLogout = () => {
    logout()
    navigate('/signed-out', { replace: true })
  }

  return (
    <div className="admin-app">
      <aside className={`admin-side ${drawerOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <span className="admin-brand-mark"><Building2 size={21} /></span>
          <div><strong>INTERN CLOUD</strong><small>Internship Management ERP</small></div>
        </div>

        <nav className="admin-nav">
          <NavLink to="/admin" end className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}><LayoutDashboard size={18} /><span>Dashboard</span></NavLink>
          <div className={`admin-nav-group ${organizationsOpen ? 'open' : ''}`}>
            <button className={`admin-nav-link admin-nav-parent ${pathname.startsWith('/admin/organizations') || pathname === '/admin/organization' ? 'active' : ''}`} onClick={() => setOrganizationsOpen((value) => !value)}><Building2 size={18} /><span>Organizations</span><ChevronDown size={15} className="admin-nav-chevron" /></button>
            {organizationsOpen && <div className="admin-nav-sub">
              <NavLink to="/admin/organizations" end className={({ isActive }) => `admin-sub-link ${isActive ? 'active' : ''}`}>All Organizations</NavLink>
              <button className="admin-sub-link" onClick={() => navigate('/admin/organizations?action=create')}>Add Organization</button>
              <NavLink to="/admin/users" className={({ isActive }) => `admin-sub-link ${isActive ? 'active' : ''}`}>Access &amp; Admins</NavLink>
            </div>}
          </div>
          {NAV.slice(2).map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>
          ))}
        </nav>
      </aside>

      <button className={`admin-scrim ${drawerOpen ? 'on' : ''}`} aria-label="Close menu" onClick={() => setDrawerOpen(false)} />

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-menu" aria-label="Open menu" onClick={() => setDrawerOpen(true)}><Menu size={20} /></button>
          <div className="admin-search-wrap">
            <label className="admin-search">
              <Search size={17} />
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} aria-label="Search organizations or admins" placeholder="Search organizations, admins..." />
            </label>
            {searchOpen && (
              <div className="admin-search-results">
                {searchResults.organizations.map((item) => <button key={item.id} onClick={() => { navigate('/admin/organizations'); setSearchOpen(false); setSearchText(item.name) }}><Building2 size={15} /><span><strong>{item.name}</strong><small>Organization • {item.code}</small></span></button>)}
                {searchResults.users.map((item) => <button key={item._id} onClick={() => { navigate('/admin/users'); setSearchOpen(false); setSearchText(item.fullName) }}><Users size={15} /><span><strong>{item.fullName}</strong><small>{item.role.replace('_', ' ')} • {item.email}</small></span></button>)}
                {!searchResults.organizations.length && !searchResults.users.length && <div className="admin-search-empty">No matching records</div>}
              </div>
            )}
          </div>
          <div className="admin-top-actions">
            <button className="admin-icon-btn" aria-label="Notifications" onClick={() => setNotificationOpen((value) => !value)}><Bell size={19} />{notifications.some((item) => !item.isRead) && <span />}</button>
            {notificationOpen && (
              <div className="admin-notifications">
                <div className="notification-head"><strong>Notifications</strong><button onClick={async () => { await api.put('/admin/notifications/read'); setNotifications((items) => items.map((item) => ({ ...item, isRead: true }))) }}>Mark all read</button></div>
                {notifications.length ? notifications.map((item) => <div className={`notification-item ${item.isRead ? '' : 'unread'}`} key={item._id}><span /><p><strong>{item.title}</strong><small>{item.message}</small></p></div>) : <div className="notification-empty">No notifications</div>}
              </div>
            )}
            <button className="admin-profile" onClick={() => setProfileOpen((value) => !value)}>
              <b>{(user?.fullName || 'Super Admin').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</b>
              <span><strong>{user?.fullName || 'Super Admin'}</strong><small>Super Admin</small></span>
              <ChevronDown size={16} />
            </button>
            {profileOpen && (
              <div className="admin-profile-menu">
                <button onClick={() => setLogoutOpen(true)}><LogOut size={16} /> Sign out</button>
              </div>
            )}
          </div>
        </header>

        <main className="admin-content"><Outlet /></main>
      </div>

      <Modal open={logoutOpen} onClose={() => setLogoutOpen(false)}>
        <h2>Log out?</h2>
        <p className="sub">You’ll need to sign in again to access the admin platform.</p>
        <div className="acts">
          <button className="btn btn-g" onClick={() => setLogoutOpen(false)}>Stay signed in</button>
          <button className="btn btn-p" onClick={confirmLogout}>Log out</button>
        </div>
      </Modal>
    </div>
  )
}
