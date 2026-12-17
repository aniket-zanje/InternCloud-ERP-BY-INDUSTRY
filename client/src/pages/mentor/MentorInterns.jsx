import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, CheckCircle2, ClipboardList, Search, Users, UserRound } from 'lucide-react'
import { api } from '../../api/client'
import Avatar from '../../components/Avatar'
import './MentorInterns.css'

const statusLabel = value => ({ ACTIVE: 'Active', COMPLETED: 'Completed', ON_HOLD: 'On hold', TERMINATED: 'Terminated' }[value] || value || '—')

export default function MentorInterns() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')

  useEffect(() => {
    let alive = true
    api.get('/mentor/interns').then(data => { if (alive) setRows(data.interns || []) })
      .catch(err => { if (alive) setError(err.message || 'Unable to load interns.') })
      .finally(() => { if (alive) setBusy(false) })
    return () => { alive = false }
  }, [])

  const filtered = useMemo(() => rows.filter(intern => {
    const name = intern.userId?.fullName || ''
    const email = intern.userId?.email || ''
    const domain = intern.domain || intern.department || ''
    const matchesQuery = `${name} ${email} ${domain}`.toLowerCase().includes(query.toLowerCase())
    return matchesQuery && (status === 'ALL' || intern.internshipStatus === status)
  }), [rows, query, status])

  const activeCount = rows.filter(i => i.internshipStatus === 'ACTIVE').length
  const completedTasks = rows.reduce((sum, i) => sum + (i.taskStats?.completed || 0), 0)
  const totalTasks = rows.reduce((sum, i) => sum + (i.taskStats?.total || 0), 0)

  return (
    <div className="mentor-interns-page">
      <header className="mi-hero">
        <div><span className="mi-eyebrow"><Users size={15} /> MENTOR WORKSPACE</span><h2>My Interns</h2><p>Manage your assigned interns, follow their progress and open their detailed performance profile.</p></div>
        <div className="mi-hero-mark"><UserRound size={52} strokeWidth={1.35} /></div>
      </header>

      <section className="mi-stats">
        <div className="mi-stat"><span className="mi-stat-icon mi-blue"><Users size={19} /></span><div><b>{busy ? '—' : rows.length}</b><small>Total interns</small></div></div>
        <div className="mi-stat"><span className="mi-stat-icon mi-green"><CheckCircle2 size={19} /></span><div><b>{busy ? '—' : activeCount}</b><small>Active interns</small></div></div>
        <div className="mi-stat"><span className="mi-stat-icon mi-purple"><ClipboardList size={19} /></span><div><b>{busy ? '—' : `${completedTasks}/${totalTasks}`}</b><small>Tasks completed</small></div></div>
        <div className="mi-stat"><span className="mi-stat-icon mi-orange"><Activity size={19} /></span><div><b>{busy || !rows.length ? '—' : `${Math.round(rows.reduce((s, i) => s + (i.attendancePercent || 0), 0) / rows.length)}%`}</b><small>Average attendance</small></div></div>
      </section>

      <section className="mi-list-panel">
        <div className="mi-list-heading"><div><h3>Assigned interns</h3><p>{filtered.length} {filtered.length === 1 ? 'intern' : 'interns'} shown</p></div><div className="mi-controls"><label className="mi-search"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email or domain" /></label><select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by internship status"><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="COMPLETED">Completed</option><option value="ON_HOLD">On hold</option><option value="TERMINATED">Terminated</option></select></div></div>

        {busy ? <div className="mi-state"><span className="mi-loader" />Loading your interns…</div> : error ? <div className="mi-state mi-error">{error}</div> : filtered.length === 0 ? <div className="mi-state"><span className="mi-empty-icon"><Users size={24} /></span><b>{rows.length ? 'No matching interns' : 'No interns assigned yet'}</b><p>{rows.length ? 'Try changing your search or status filter.' : 'Interns assigned to your mentor account will appear here.'}</p>{(query || status !== 'ALL') && <button className="mi-clear" onClick={() => { setQuery(''); setStatus('ALL') }}>Clear filters</button>}</div> : (
          <div className="mi-card-grid">
            {filtered.map(intern => {
              const user = intern.userId || {}
              const stats = intern.taskStats || {}
              const progress = stats.total ? Math.round((stats.completed || 0) / stats.total * 100) : 0
              const attendance = intern.attendancePercent || 0
              return (
                <article className="mi-intern-card" key={intern._id}>
                  <div className="mi-card-top"><div className="mi-person"><span className="mi-avatar"><Avatar photo={user.profileImage} name={user.fullName || 'Intern'} /></span><div><h4>{user.fullName || 'Intern'}</h4><p>{user.email || 'Email not available'}</p></div></div><span className={`mi-status mi-status-${(intern.internshipStatus || '').toLowerCase()}`}>{statusLabel(intern.internshipStatus)}</span></div>
                  <div className="mi-domain">{intern.domain || intern.department || 'General domain'}</div>
                  <div className="mi-progress-block"><div className="mi-progress-label"><span>Task completion</span><b>{progress}%</b></div><div className="mi-progress-track"><i style={{ width: `${progress}%` }} /></div><small>{stats.completed || 0} of {stats.total || 0} tasks completed</small></div>
                  <div className="mi-card-metrics"><div><b>{attendance}%</b><small>Attendance</small></div><div><b>{stats.pending || 0}</b><small>Pending tasks</small></div><div><b>{stats.submitted || 0}</b><small>Submitted</small></div></div>
                  <Link className="mi-view-btn" to={`/mentor/interns/${intern._id}`}>View intern profile <ArrowRight size={16} /></Link>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
