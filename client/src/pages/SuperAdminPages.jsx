import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Building2, Plus, Search, Users, Download, ShieldCheck, Database, Bell, SlidersHorizontal, EllipsisVertical, Trash2 } from 'lucide-react'
import { api } from '../api/client'

const dateFmt = (value) => value ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : '—'
const dateInputFmt = (value) => value ? new Date(value).toISOString().slice(0, 10) : ''
const accessState = (organization) => {
  const now = new Date()
  const start = organization.accessStartDate ? new Date(organization.accessStartDate) : null
  const end = organization.accessEndDate ? new Date(organization.accessEndDate) : null
  if (start && now < start) return { label: 'Upcoming', tone: 'upcoming' }
  if (end && now > end) return { label: 'Expired', tone: 'expired' }
  if (start || end) return { label: 'Available', tone: 'available' }
  return { label: 'No limit', tone: 'unlimited' }
}

export function OrganizationsPage() {
  const location = useLocation()
  const [organizations, setOrganizations] = useState([])
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(location.search.includes('action=create'))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [rowMenu, setRowMenu] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [editTarget, setEditTarget] = useState(null)

  const load = () => api.get('/admin/organizations').then((data) => setOrganizations(data.organizations)).catch((err) => setError(err.message))
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!rowMenu) return
    const closeMenu = (event) => {
      if (!event.target.closest('.table-menu') && !event.target.closest('.row-action-menu')) setRowMenu(null)
    }
    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [rowMenu])

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setSaving(true)
    setError('')
    try {
      const accessStartDate = form.elements.namedItem('accessStartDate')?.value || null
      const accessEndDate = form.elements.namedItem('accessEndDate')?.value || null

      if (editTarget) {
        await api.put(`/admin/organizations/${editTarget.id}`, {
          body: { accessStartDate, accessEndDate }
        })
      } else {
        const body = {
          organizationName: form.elements.namedItem('organizationName')?.value || '',
          organizationCode: form.elements.namedItem('organizationCode')?.value || '',
          email: form.elements.namedItem('email')?.value || '',
          phone: form.elements.namedItem('phone')?.value || '',
          industry: form.elements.namedItem('industry')?.value || '',
          address: form.elements.namedItem('address')?.value || '',
          adminName: form.elements.namedItem('adminName')?.value || '',
          adminEmail: form.elements.namedItem('adminEmail')?.value || '',
          adminPassword: form.elements.namedItem('adminPassword')?.value || '',
          accessStartDate,
          accessEndDate
        }
        await api.post('/admin/organizations', { body })
      }
      setOpen(false)
      setEditTarget(null)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (organization, status) => {
    await api.put(`/admin/organizations/${organization.id}`, { body: { status } })
    await load()
  }

  const deleteOrganization = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/admin/organizations/${deleteTarget.id}`)
      setDeleteTarget(null)
      setRowMenu(null)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const visible = organizations.filter((organization) =>
    `${organization.name} ${organization.code} ${organization.email || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return <>
    <div className="admin-heading compact">
      <div><h1>Organizations</h1><p>Manage platform organizations and access</p></div>
      <button className="admin-primary" onClick={() => { setEditTarget(null); setOpen(true) }}><Plus size={17} /> Add Organization</button>
    </div>
    {error && <div className="admin-alert">{error}</div>}
    <section className="admin-panel manage-panel">
      <div className="admin-toolbar"><label className="manage-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search organizations..." /></label><span>{visible.length} organizations</span></div>
      <div className="admin-table-wrap"><table className="admin-table management-table">
        <thead><tr><th>Organization</th><th>Admin</th><th>Users</th><th>Interns</th><th>Status</th><th>Access Period</th><th>Created</th><th /></tr></thead>
        <tbody>{visible.map((organization, index) => <tr key={organization.id}>
          <td><span className={`org-logo org-${index % 3}`}>{organization.name[0]}</span><div><strong>{organization.name}</strong><small>{organization.code}</small></div></td>
          <td>{organization.admin?.fullName || 'Not assigned'}</td><td>{organization.users}</td><td>{organization.interns}</td>
          <td><select className="status-select" value={organization.status} onChange={(event) => changeStatus(organization, event.target.value)}><option>ACTIVE</option><option>INACTIVE</option><option>SUSPENDED</option></select></td>
          <td>{(() => { const access = accessState(organization); return <div className="access-period"><span className={`access-state ${access.tone}`}>{access.label}</span><small>{organization.accessStartDate ? dateFmt(organization.accessStartDate) : 'Always'} – {organization.accessEndDate ? dateFmt(organization.accessEndDate) : 'No end'}</small></div> })()}</td>
          <td>{dateFmt(organization.createdAt)}</td><td className="table-action"><button className="table-menu" aria-label={`Actions for ${organization.name}`} onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setRowMenu(rowMenu?.id === organization.id ? null : { id: organization.id, left: Math.max(8, rect.right - 155), top: rect.bottom + 6 }) }}><EllipsisVertical size={17} /></button>{rowMenu?.id === organization.id && <div className="row-action-menu" style={{ left: rowMenu.left, top: rowMenu.top }}><button onClick={() => changeStatus(organization, 'ACTIVE')}>Set active</button><button onClick={() => changeStatus(organization, 'INACTIVE')}>Set inactive</button><button onClick={() => changeStatus(organization, 'SUSPENDED')}>Suspend organization</button><button onClick={() => { setEditTarget(organization); setOpen(true); setRowMenu(null) }}>Edit access period</button><button className="danger" onClick={() => setDeleteTarget(organization)}><Trash2 size={14} /> Delete organization</button></div>}</td>
        </tr>)}</tbody>
      </table></div>
    </section>

    {open && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setOpen(false); setEditTarget(null) } }}>
      <form className="admin-modal" onSubmit={submit}><div className="admin-modal-head"><div><h2>{editTarget ? 'Edit Access Period' : 'Add Organization'}</h2><p>{editTarget ? `Set service availability for ${editTarget.name}` : 'Create an organization and primary admin'}</p></div><button type="button" onClick={() => { setOpen(false); setEditTarget(null) }}>×</button></div>
        <div className="admin-form-grid">
          <label>Organization name<input name="organizationName" required placeholder="Acme Education" defaultValue={editTarget?.name || ''} /></label>
          <label>Organization code<input name="organizationCode" required placeholder="ACME" defaultValue={editTarget?.code || ''} /></label>
          <label>Organization email<input name="email" type="email" placeholder="admin@acme.com" defaultValue={editTarget?.email || ''} /></label>
          <label>Phone<input name="phone" placeholder="+91 98765 43210" defaultValue={editTarget?.phone || ''} /></label>
          <label>Industry<input name="industry" placeholder="Technology" defaultValue={editTarget?.industry || ''} /></label>
          <label>Address<input name="address" placeholder="City, State" defaultValue={editTarget?.address || ''} /></label>
          <label>Access start date<input name="accessStartDate" type="date" defaultValue={editTarget ? dateInputFmt(editTarget.accessStartDate) : ''} /></label>
          <label>Access end date<input name="accessEndDate" type="date" defaultValue={editTarget ? dateInputFmt(editTarget.accessEndDate) : ''} /></label>
          {!editTarget && <><label>Admin name<input name="adminName" required placeholder="Primary Administrator" /></label>
          <label>Admin email<input name="adminEmail" type="email" required placeholder="admin@acme.com" /></label>
          <label className="wide">Admin temporary password<input name="adminPassword" type="password" placeholder="Defaults to Admin@123" /></label></>} 
        </div>
        <div className="admin-modal-actions"><button type="button" className="admin-secondary" onClick={() => { setOpen(false); setEditTarget(null) }}>Cancel</button><button className="admin-primary" disabled={saving}>{saving ? 'Saving...' : editTarget ? 'Save Access Period' : 'Create Organization'}</button></div>
      </form>
    </div>}
    {deleteTarget && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}><div className="admin-modal confirm-modal"><div className="confirm-icon"><Trash2 size={22} /></div><h2>Delete organization?</h2><p>This permanently removes <strong>{deleteTarget.name}</strong> and its organization-owned records.</p><div className="admin-modal-actions"><button className="admin-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="admin-danger" disabled={deleting} onClick={deleteOrganization}>{deleting ? 'Deleting...' : 'Delete Organization'}</button></div></div></div>}
  </>
}

export function UsersPage() {
  const location = useLocation()
  const [users, setUsers] = useState([])
  const [role, setRole] = useState('ALL')
  const [search, setSearch] = useState('')
  const [organizations, setOrganizations] = useState([])
  const [createOpen, setCreateOpen] = useState(location.search.includes('create=1'))
  const [saving, setSaving] = useState(false)
  const [rowMenu, setRowMenu] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = () => api.get('/admin/users').then((data) => setUsers(data.users)).catch(() => {})
  useEffect(() => {
    load()
    api.get('/admin/organizations').then((data) => setOrganizations(data.organizations)).catch(() => {})
  }, [])
  useEffect(() => {
    if (!rowMenu) return
    const closeMenu = (event) => {
      if (!event.target.closest('.table-menu') && !event.target.closest('.row-action-menu')) setRowMenu(null)
    }
    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [rowMenu])

  const visible = users.filter((user) => (role === 'ALL' || user.role === role) && `${user.fullName} ${user.email}`.toLowerCase().includes(search.toLowerCase()))
  const createAdmin = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setSaving(true)
    try {
      await api.post('/admin/users', { body: {
        organizationId: form.organizationId.value,
        fullName: form.fullName.value,
        email: form.email.value,
        password: form.password.value,
        role: form.role.value
      } })
      setCreateOpen(false)
      await load()
    } finally {
      setSaving(false)
    }
  }

  const deleteUser = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`)
      setDeleteTarget(null)
      setRowMenu(null)
      await load()
    } finally {
      setDeleting(false)
    }
  }

  const setStatus = async (user, status) => {
    await api.put(`/admin/users/${user._id}/status`, { body: { status } })
    setUsers((items) => items.map((item) => item._id === user._id ? { ...item, status } : item))
  }

  return <>
    <div className="admin-heading compact"><div><h1>Platform Users</h1><p>Review accounts and access across organizations</p></div><button className="admin-primary" onClick={() => setCreateOpen(true)}><Plus size={17} /> Create Admin</button></div>
    <section className="admin-panel manage-panel">
      <div className="admin-toolbar"><label className="manage-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users..." /></label><div className="role-filter">{['ALL','ORG_ADMIN','MENTOR','CANDIDATE'].map((item) => <button className={role === item ? 'active' : ''} key={item} onClick={() => setRole(item)}>{item === 'CANDIDATE' ? 'INTERNS' : item.replace('_',' ')}</button>)}</div></div>
      <div className="admin-table-wrap"><table className="admin-table management-table"><thead><tr><th>User</th><th>Organization</th><th>Role</th><th>Last Login</th><th>Status</th><th /></tr></thead>
        <tbody>{visible.map((user) => <tr key={user._id}><td><span className="user-avatar">{user.fullName.split(' ').map((part) => part[0]).join('').slice(0,2)}</span><div><strong>{user.fullName}</strong><small>{user.email}</small></div></td><td>{user.organizationId?.organizationName || '—'}</td><td><span className="role-chip">{user.role}</span></td><td>{dateFmt(user.lastLogin)}</td><td><select className="status-select" value={user.status} onChange={(event) => setStatus(user, event.target.value)}><option>ACTIVE</option><option>INACTIVE</option><option>BLOCKED</option></select></td><td className="table-action"><button className="table-menu" aria-label={`Actions for ${user.fullName}`} onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setRowMenu(rowMenu?.id === user._id ? null : { id: user._id, left: Math.max(8, rect.right - 155), top: rect.bottom + 6 }) }}><EllipsisVertical size={17} /></button>{rowMenu?.id === user._id && <div className="row-action-menu" style={{ left: rowMenu.left, top: rowMenu.top }}><button onClick={() => setStatus(user, 'ACTIVE')}>Set active</button><button onClick={() => setStatus(user, 'INACTIVE')}>Set inactive</button><button onClick={() => setStatus(user, 'BLOCKED')}>Block user</button><button className="danger" onClick={() => setDeleteTarget(user)}><Trash2 size={14} /> Delete user</button></div>}</td></tr>)}</tbody>
      </table></div>
    </section>
    {createOpen && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setCreateOpen(false)}>
      <form className="admin-modal" onSubmit={createAdmin}><div className="admin-modal-head"><div><h2>Create Platform User</h2><p>Add an organization administrator or mentor</p></div><button type="button" onClick={() => setCreateOpen(false)}>×</button></div>
        <div className="admin-form-grid">
          <label className="wide">Organization<select name="organizationId" required><option value="">Select organization</option>{organizations.map((organization) => <option value={organization.id} key={organization.id}>{organization.name}</option>)}</select></label>
          <label>Full name<input name="fullName" required placeholder="Full name" /></label>
          <label>Role<select name="role"><option value="ORG_ADMIN">Organization Admin</option><option value="MENTOR">Mentor</option></select></label>
          <label>Email<input name="email" type="email" required placeholder="name@organization.com" /></label>
          <label>Password<input name="password" type="password" placeholder="Defaults to Admin@123" /></label>
        </div>
        <div className="admin-modal-actions"><button type="button" className="admin-secondary" onClick={() => setCreateOpen(false)}>Cancel</button><button className="admin-primary" disabled={saving}>{saving ? 'Creating...' : 'Create User'}</button></div>
      </form>
    </div>}
    {deleteTarget && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}><div className="admin-modal confirm-modal"><div className="confirm-icon"><Trash2 size={22} /></div><h2>Delete user?</h2><p>This permanently removes <strong>{deleteTarget.fullName}</strong> and their direct internship records.</p><div className="admin-modal-actions"><button className="admin-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="admin-danger" disabled={deleting} onClick={deleteUser}>{deleting ? 'Deleting...' : 'Delete User'}</button></div></div></div>}
  </>
}

export function ReportsPage() {
  const [data, setData] = useState(null)
  useEffect(() => { api.get('/admin/overview').then(setData).catch(() => setData(null)) }, [])
  const exportReport = () => {
    if (!data) return
    const rows = [['Metric','Value'], ['Organizations',data.stats.organizations], ['Users',data.stats.users], ['Active interns',data.stats.interns], ['Internship openings',data.stats.openings]]
    const csv = rows.map((row) => row.join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'interncloud-platform-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }
  return <><div className="admin-heading compact"><div><h1>Reports &amp; Analytics</h1><p>Platform-wide performance and growth reports</p></div><button className="admin-secondary" onClick={exportReport}><Download size={16} /> Export Report</button></div>
    <section className="report-grid"><article className="admin-panel"><BarChartIcon /><h2>Organizations</h2><p>Total registered organizations</p><strong>{data?.stats.organizations ?? '—'}</strong></article><article className="admin-panel"><Users size={28} /><h2>User Distribution</h2><p>Active platform accounts</p><strong>{data?.stats.users ?? '—'}</strong></article><article className="admin-panel"><Building2 size={28} /><h2>Internship Activity</h2><p>Current active internships</p><strong>{data?.stats.interns ?? '—'} active</strong></article></section>
  </>
}

function BarChartIcon() { return <SlidersHorizontal size={28} /> }

export function SettingsPage() {
  const [email, setEmail] = useState(false)
  const [registrations, setRegistrations] = useState(true)
  const [notifications, setNotifications] = useState(true)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    api.get('/admin/settings').then(({ settings }) => {
      setEmail(settings.twoFactorRequired === true)
      setRegistrations(settings.organizationRegistrations !== false)
      setNotifications(settings.systemNotifications !== false)
    }).catch(() => {})
  }, [])
  const save = async () => {
    setSaving(true)
    await api.put('/admin/settings', { body: { twoFactorRequired: email, organizationRegistrations: registrations, systemNotifications: notifications } }).finally(() => setSaving(false))
  }
  return <><div className="admin-heading compact"><div><h1>Platform Settings</h1><p>Configure global platform behavior</p></div></div>
    <section className="settings-grid"><article className="admin-panel"><ShieldCheck size={22} /><h2>Security</h2><label className="setting-row"><span><strong>Two-factor authentication</strong><small>Require 2FA for administrator accounts</small></span><input type="checkbox" checked={email} onChange={(event) => setEmail(event.target.checked)} /></label></article>
      <article className="admin-panel"><Database size={22} /><h2>Organizations</h2><label className="setting-row"><span><strong>Organization registrations</strong><small>Allow administrators to add new organizations</small></span><input type="checkbox" checked={registrations} onChange={(event) => setRegistrations(event.target.checked)} /></label></article>
      <article className="admin-panel"><Bell size={22} /><h2>Notifications</h2><label className="setting-row"><span><strong>System notifications</strong><small>Send operational alerts to super administrators</small></span><input type="checkbox" checked={notifications} onChange={(event) => setNotifications(event.target.checked)} /></label></article>
    </section>
    <div className="admin-modal-actions"><button className="admin-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button></div>
  </>
}

export function AuditPage() {
  const [logs, setLogs] = useState([])
  useEffect(() => { api.get('/admin/audit').then((data) => setLogs(data.logs)).catch(() => setLogs([])) }, [])
  if (logs.length) {
    return <><div className="admin-heading compact"><div><h1>Audit Logs</h1><p>Track administrative activity across the platform</p></div></div>
      <section className="admin-panel manage-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Action</th><th>Module</th><th>Performed by</th><th>Time</th></tr></thead><tbody>{logs.map((log) => <tr key={log._id}><td>{log.action}</td><td>{log.module}</td><td>{log.performedBy?.fullName || 'System'}</td><td>{dateFmt(log.createdAt)}</td></tr>)}</tbody></table></div></section>
    </>
  }
  return <><div className="admin-heading compact"><div><h1>Audit Logs</h1><p>Track administrative activity across the platform</p></div></div>
    <section className="admin-panel manage-panel"><div className="admin-state"><p>No audit activity recorded yet.</p></div></section>
  </>
}
