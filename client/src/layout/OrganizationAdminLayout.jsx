import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Building2, BriefcaseBusiness, GraduationCap, LayoutDashboard, LogOut, Menu, Users } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function OrganizationAdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const signOut = () => {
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
          <NavLink to="/admin/organization" end className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} /><span>Dashboard</span>
          </NavLink>
          <NavLink to="/admin/organization/internships" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <BriefcaseBusiness size={18} /><span>Internships</span>
          </NavLink>
          <NavLink to="/admin/organization/applications" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <Users size={18} /><span>Applications</span>
          </NavLink>
          <NavLink to="/admin/organization/active-applicants" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <GraduationCap size={18} /><span>Active Applicants</span>
          </NavLink>
        </nav>
      </aside>

      <button className={`admin-scrim ${drawerOpen ? 'on' : ''}`} aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-menu" aria-label="Open menu" onClick={() => setDrawerOpen(true)}><Menu size={20} /></button>
          <div className="oa-topbar-title">
            {pathname.endsWith('/active-applicants') ? 'Active Applicants'
              : pathname.endsWith('/applications') ? 'Applications'
                : pathname.endsWith('/internships') ? 'Internships' : 'Organization workspace'}
          </div>
          <div className="admin-top-actions">
            <div className="admin-profile">
              <b>{(user?.fullName || 'Admin').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</b>
              <span><strong>{user?.fullName || 'Organization Admin'}</strong><small>Organization Admin</small></span>
            </div>
            <button className="oa-logout" onClick={signOut}><LogOut size={16} /><span>Sign out</span></button>
          </div>
        </header>
        <main className="admin-content"><Outlet /></main>
      </div>
    </div>
  )
}
