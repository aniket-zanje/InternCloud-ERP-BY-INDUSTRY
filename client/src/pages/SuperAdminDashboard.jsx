import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2, Users, GraduationCap, BriefcaseBusiness,
  UserPlus, Settings, ChartNoAxesCombined,
  EllipsisVertical
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const fmtDate = (value) => value ? new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
}).format(new Date(value)) : '—'

export default function SuperAdminDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [periodOpen, setPeriodOpen] = useState(false)
  const [range, setRange] = useState('30')
  const [rowMenu, setRowMenu] = useState(null)
  const [recentAudit, setRecentAudit] = useState([])
  const [settings, setSettings] = useState({})

  const loadOverview = (selectedRange = range) => {
    setError('')
    api.get(`/admin/overview?range=${selectedRange}`).then(setData).catch((err) => setError(err.message))
  }

  useEffect(() => {
    if (!rowMenu) return
    const closeMenu = (event) => {
      if (!event.target.closest('.table-menu') && !event.target.closest('.row-action-menu')) setRowMenu(null)
    }
    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [rowMenu])

  useEffect(() => {
    loadOverview('30')
    api.get('/admin/audit').then(({ logs }) => setRecentAudit(logs.slice(0, 5))).catch(() => setRecentAudit([]))
    api.get('/admin/settings').then(({ settings }) => setSettings(settings)).catch(() => setSettings({}))
  }, [])

  const selectRange = (value) => {
    setRange(value)
    setPeriodOpen(false)
    setData(null)
    loadOverview(value)
  }

  const periodLabel = { '7': 'Last 7 Days', '30': 'Last 30 Days', '90': 'Last 90 Days', '365': 'Last 12 Months' }[range]

  const changeOrganizationStatus = async (organization, status) => {
    await api.put(`/admin/organizations/${organization.id}`, { body: { status } })
    setRowMenu(null)
    loadOverview(range)
  }

  if (error) return <div className="admin-state error">{error}</div>
  if (!data) return <div className="admin-state"><span className="spin" /></div>

  const stats = [
    { label: 'Total Organizations', value: data.stats.organizations, note: 'in platform', icon: Building2, color: 'violet' },
    { label: 'Total Users', value: data.stats.users.toLocaleString(), note: 'registered accounts', icon: Users, color: 'indigo' },
    { label: 'Active Interns', value: data.stats.interns, note: 'active placements', icon: GraduationCap, color: 'sky' },
    { label: 'Total Internships', value: data.stats.openings, note: 'open or closed openings', icon: BriefcaseBusiness, color: 'blue' }
  ]

  const maxOrganization = Math.max(...data.growth.map((row) => row.organizations), 1)
  const maxUser = Math.max(...data.growth.map((row) => row.users), 1)

  const roleMap = {
    CANDIDATE: ['Interns', '#8b5cf6'],
    ORG_ADMIN: ['Organization Admins', '#3b82f6'],
    MENTOR: ['Mentors', '#38bdf8']
  }
  const totalRoles = data.roleCounts.reduce((sum, row) => sum + row.count, 0) || 1
  const roleSegments = data.roleCounts.reduce((segments, row) => {
    const [, color] = roleMap[row._id] || [row._id, '#94a3b8']
    const start = segments.cursor
    const end = start + (row.count / totalRoles) * 100
    segments.values.push(`${color} ${start}% ${end}%`)
    segments.cursor = end
    return segments
  }, { cursor: 0, values: [] }).values

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Welcome, {user?.fullName?.split(' ')[0] || 'Super Admin'} <span>👋</span></h1>

        </div>
        <div className="admin-period-wrap">
          <button className="admin-period" onClick={() => setPeriodOpen((value) => !value)}>{periodLabel} <span>⌄</span></button>
          {periodOpen && <div className="admin-period-menu">{Object.entries({ '7': 'Last 7 Days', '30': 'Last 30 Days', '90': 'Last 90 Days', '365': 'Last 12 Months' }).map(([value, label]) => <button key={value} className={range === value ? 'active' : ''} onClick={() => selectRange(value)}>{label}</button>)}</div>}
        </div>
      </div>

      <section className="admin-stats">
        {stats.map(({ label, value, note, icon: Icon, color }) => (
          <article className="admin-stat" key={label}>
            <span className={`admin-stat-icon ${color}`}><Icon size={23} /></span>
            <div><p>{label}</p><strong>{value}</strong><small>{note}</small></div>
          </article>
        ))}
      </section>

      <section className="admin-analytics">
        <article className="admin-panel growth-panel">
          <div className="admin-panel-head"><h2>Platform Growth</h2><div className="chart-legend"><span className="purple">Organizations</span><span className="blue">Users</span></div></div>
          <div className="admin-chart">
            <div className="chart-axis"><span>{maxUser}</span><span>{Math.round(maxUser * .75)}</span><span>{Math.round(maxUser * .5)}</span><span>{Math.round(maxUser * .25)}</span><span>0</span></div>
            <div className="chart-area">
              <div className="chart-grid"><i /><i /><i /><i /><i /></div>
              <svg viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label="Platform growth chart">
                <polyline points={data.growth.map((row, index) => `${index * (600 / Math.max(data.growth.length - 1, 1))},${180 - (row.users / Math.max(maxUser, 1)) * 150}`).join(' ')} fill="none" stroke="#38bdf8" strokeWidth="3" />
                <polyline points={data.growth.map((row, index) => `${index * (600 / Math.max(data.growth.length - 1, 1))},${180 - (row.organizations / Math.max(maxOrganization, 1)) * 150}`).join(' ')} fill="none" stroke="#8b5cf6" strokeWidth="3" />
              </svg>
              <div className="chart-labels">{data.growth.map((row) => <span key={row.month}>{row.month}</span>)}</div>
            </div>
          </div>
        </article>

        <article className="admin-panel role-panel">
          <h2>Users by Role</h2>
          <div className="role-content">
            <div className="role-donut" style={{ background: `conic-gradient(${roleSegments.join(',')})` }}><div><strong>{data.stats.users.toLocaleString()}</strong><span>Total Users</span></div></div>
            <div className="role-list">
              {data.roleCounts.map((row) => {
                const [label, color] = roleMap[row._id] || [row._id, '#94a3b8']
                return <div key={row._id}><span className="role-dot" style={{ background: color }} /><p>{label}<strong>{row.count}</strong><small>{Math.round((row.count / totalRoles) * 100)}%</small></p></div>
              })}
            </div>
          </div>
        </article>
      </section>

      <section className="admin-bottom">
        <article className="admin-panel organizations-panel">
          <div className="admin-panel-head"><h2>Recent Organizations</h2><button onClick={() => navigate('/admin/organizations')}>View All <span>→</span></button></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Organization</th><th>Admin</th><th>Interns</th><th>Status</th><th>Created</th><th /></tr></thead>
              <tbody>{data.recentOrganizations.map((organization, index) => (
                <tr key={organization.id}>
                  <td><span className={`org-logo org-${index % 3}`}>{organization.name[0]}</span><strong>{organization.name}</strong></td>
                  <td><span className="initials">{organization.admin.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span>{organization.admin}</td>
                  <td>{organization.interns}</td>
                  <td><span className={`status status-${organization.status.toLowerCase()}`}>{organization.status}</span></td>
                  <td>{fmtDate(organization.createdAt)}</td>
                  <td className="table-action"><button className="table-menu" aria-label={`Actions for ${organization.name}`} onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setRowMenu(rowMenu?.id === organization.id ? null : { id: organization.id, left: Math.max(8, rect.right - 155), top: rect.bottom + 6 }) }}><EllipsisVertical size={17} /></button>{rowMenu?.id === organization.id && <div className="row-action-menu" style={{ left: rowMenu.left, top: rowMenu.top }}><button onClick={() => navigate('/admin/organizations')}>View organizations</button><button onClick={() => changeOrganizationStatus(organization, organization.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}>{organization.status === 'ACTIVE' ? 'Suspend organization' : 'Activate organization'}</button></div>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </article>

        <article className="admin-panel quick-panel">
          <h2>Quick Actions</h2>
          <div className="quick-grid">
            <button onClick={() => navigate('/admin/organizations')}><span><Building2 size={24} /></span><strong>Add Organization</strong></button>
            <button onClick={() => navigate('/admin/users?create=1')}><span><UserPlus size={24} /></span><strong>Create Admin</strong></button>
            <button onClick={() => navigate('/admin/settings')}><span><Settings size={24} /></span><strong>Platform Settings</strong></button>
            <button onClick={() => navigate('/admin/reports')}><span><ChartNoAxesCombined size={24} /></span><strong>View Reports</strong></button>
          </div>
        </article>
      </section>

      <section className="admin-activity-grid">
        <article className="admin-panel recent-audit-panel">
          <div className="admin-panel-head"><h2>Recent Audit Activity</h2><button onClick={() => navigate('/admin/audit')}>View All <span>→</span></button></div>
          {recentAudit.length ? <div className="audit-timeline">{recentAudit.map((log) => <div className="audit-timeline-item" key={log._id}><span /><p><strong>{log.action}</strong><small>{log.module} • {log.performedBy?.fullName || 'System'} • {fmtDate(log.createdAt)}</small></p></div>)}</div> : <div className="admin-empty-panel">No audit activity yet.</div>}
        </article>

        <article className="admin-panel platform-settings-panel">
          <div className="admin-panel-head"><h2>Platform Settings</h2><button onClick={() => navigate('/admin/settings')}>Manage <span>→</span></button></div>
          <div className="settings-summary">
            <button onClick={() => navigate('/admin/settings')}><span className={settings.twoFactorRequired ? 'enabled' : ''} /><p><strong>Two-factor authentication</strong><small>{settings.twoFactorRequired ? 'Required' : 'Not required'}</small></p></button>
            <button onClick={() => navigate('/admin/settings')}><span className={settings.organizationRegistrations !== false ? 'enabled' : ''} /><p><strong>Organization registrations</strong><small>{settings.organizationRegistrations !== false ? 'Enabled' : 'Disabled'}</small></p></button>
            <button onClick={() => navigate('/admin/settings')}><span className={settings.systemNotifications !== false ? 'enabled' : ''} /><p><strong>System notifications</strong><small>{settings.systemNotifications !== false ? 'Enabled' : 'Disabled'}</small></p></button>
          </div>
        </article>
      </section>
    </>
  )
}
