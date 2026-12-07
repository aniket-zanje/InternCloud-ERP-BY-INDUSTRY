import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import './MentorOverview.css'

const STATUS_LABELS = {
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under review',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  OVERDUE: 'Overdue',
  EXPIRED: 'Expired',
}

const statusClass = (status = 'ASSIGNED') => {
  const value = status.toLowerCase()
  if (['completed'].includes(value)) return 'success'
  if (['submitted', 'under_review'].includes(value)) return 'info'
  if (['overdue', 'expired', 'rejected'].includes(value)) return 'danger'
  if (value === 'in_progress') return 'warning'
  return 'neutral'
}

const formatDate = (value) => {
  if (!value) return 'Not set'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function MentorOverview() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  const fetchTasks = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await api.get('/tasks/mentor')
      setTasks(Array.isArray(data?.tasks) ? data.tasks : [])
    } catch (err) {
      setError(err?.message || 'Unable to load your dashboard. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchTasks() }, [])

  const stats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter(t => t.status === 'COMPLETED').length
    const waiting = tasks.filter(t => ['ASSIGNED', 'IN_PROGRESS'].includes(t.status)).length
    const review = tasks.filter(t => ['SUBMITTED', 'UNDER_REVIEW'].includes(t.status)).length
    const overdue = tasks.filter(t => ['OVERDUE', 'EXPIRED'].includes(t.status)).length
    const interns = new Set(tasks.map(t => t.internId?._id).filter(Boolean)).size
    return [
      { label: 'Total tasks', value: total, note: 'Tasks assigned by you', icon: '▤', tone: 'blue' },
      { label: 'Active interns', value: interns, note: 'Interns with assigned tasks', icon: '♙', tone: 'violet' },
      { label: 'Awaiting action', value: waiting, note: 'Assigned or in progress', icon: '◷', tone: 'amber' },
      { label: 'For review', value: review, note: 'Submissions to check', icon: '✓', tone: 'teal' },
    ]
  }, [tasks])

  const completedCount = tasks.filter(t => t.status === 'COMPLETED').length
  const completion = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0
  const overdueCount = tasks.filter(t => ['OVERDUE', 'EXPIRED'].includes(t.status)).length

  const filteredTasks = tasks.filter(task => {
    const internName = task.internId?.userId?.fullName || ''
    const haystack = `${internName} ${task.title || ''} ${task.status || ''}`.toLowerCase()
    return haystack.includes(query.toLowerCase())
  }).slice(0, 7)

  if (loading) {
    return <div className="mentor-loading"><span className="mentor-spinner" />Loading your mentoring workspace…</div>
  }

  if (error) {
    return (
      <section className="mentor-error">
        <div className="mentor-error-icon">!</div>
        <div><h2>Dashboard could not load</h2><p>{error}</p></div>
        <button type="button" onClick={fetchTasks}>Try again</button>
      </section>
    )
  }

  return (
    <div className="mentor-dashboard">
      <section className="mentor-welcome">
        <div className="mentor-welcome-copy">
          <span className="mentor-eyebrow">MENTOR WORKSPACE</span>
          <h2>Your mentoring, at a glance.</h2>
          <p>Track assigned work, follow intern progress and review submissions from one place.</p>
          <div className="mentor-welcome-actions">
            <Link to="/mentor/assign-tasks" className="mentor-primary-action">＋ Assign a task</Link>
            <Link to="/mentor/interns" className="mentor-secondary-action">View my interns <span>→</span></Link>
          </div>
        </div>
        <div className="mentor-welcome-art" aria-hidden="true">
          <div className="mentor-art-orbit orbit-one" />
          <div className="mentor-art-orbit orbit-two" />
          <div className="mentor-art-card"><span>✦</span><b>Mentor</b><small>Workspace</small></div>
          <i className="mentor-art-dot dot-one" /><i className="mentor-art-dot dot-two" />
        </div>
      </section>

      <div className="mentor-section-heading">
        <div><span className="mentor-eyebrow">OVERVIEW</span><h3>Workspace summary</h3></div>
        <button className="mentor-refresh" type="button" onClick={fetchTasks}>↻ Refresh data</button>
      </div>

      <section className="mentor-stat-grid">
        {stats.map((stat) => (
          <article className="mentor-stat-card" key={stat.label}>
            <div className={`mentor-stat-icon ${stat.tone}`}>{stat.icon}</div>
            <div className="mentor-stat-content"><span>{stat.label}</span><strong>{stat.value}</strong><small>{stat.note}</small></div>
            <div className={`mentor-stat-accent ${stat.tone}`} />
          </article>
        ))}
      </section>

      <section className="mentor-insight-grid">
        <article className="mentor-panel mentor-progress-panel">
          <div className="mentor-panel-heading"><div><span className="mentor-eyebrow">TASK HEALTH</span><h3>Completion overview</h3></div><span className="mentor-mini-icon">◔</span></div>
          <div className="mentor-progress-row">
            <div className="mentor-progress-ring" style={{ '--progress': `${completion}%` }}><div><strong>{completion}%</strong><small>Completed</small></div></div>
            <div className="mentor-progress-details">
              <div><span className="mentor-legend-dot done" />Completed <b>{completedCount}</b></div>
              <div><span className="mentor-legend-dot review" />For review <b>{stats[3].value}</b></div>
              <div><span className="mentor-legend-dot late" />Overdue / expired <b>{overdueCount}</b></div>
            </div>
          </div>
        </article>
        <article className="mentor-panel mentor-shortcut-panel">
          <div><span className="mentor-eyebrow">QUICK ACCESS</span><h3>Keep things moving</h3><p>Jump straight into the tasks that need your attention.</p></div>
          <div className="mentor-shortcuts">
            <Link to="/mentor/reviews"><span className="shortcut-icon review-icon">✓</span><span><b>Review submissions</b><small>Check intern work</small></span><i>→</i></Link>
            <Link to="/mentor/attendance"><span className="shortcut-icon attendance-icon">◷</span><span><b>Attendance</b><small>View attendance records</small></span><i>→</i></Link>
            <Link to="/mentor/performance"><span className="shortcut-icon performance-icon">↗</span><span><b>Performance</b><small>Track intern progress</small></span><i>→</i></Link>
          </div>
        </article>
      </section>

      <section className="mentor-panel mentor-task-panel">
        <div className="mentor-task-heading">
          <div><span className="mentor-eyebrow">RECENT ACTIVITY</span><h3>Recently assigned tasks</h3><p>Latest tasks created under your mentor account.</p></div>
          <Link to="/mentor/tasks" className="mentor-view-all">View all tasks <span>→</span></Link>
        </div>
        <div className="mentor-task-tools"><label className="mentor-search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search intern or task…" /></label><span className="mentor-result-count">{filteredTasks.length} shown</span></div>
        {filteredTasks.length === 0 ? (
          <div className="mentor-empty"><div>▤</div><h4>{tasks.length ? 'No matching tasks found' : 'No tasks assigned yet'}</h4><p>{tasks.length ? 'Try another search term.' : 'Assign your first task to start tracking intern progress.'}</p>{!tasks.length && <Link to="/mentor/assign-tasks" className="mentor-primary-action">＋ Assign a task</Link>}</div>
        ) : (
          <div className="mentor-table-wrap"><table className="mentor-task-table"><thead><tr><th>INTERN</th><th>TASK DETAILS</th><th>PRIORITY</th><th>DUE DATE</th><th>STATUS</th></tr></thead><tbody>
            {filteredTasks.map(task => {
              const internName = task.internId?.userId?.fullName || 'Intern'
              const initials = internName.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
              const priority = (task.priority || 'MEDIUM').toLowerCase()
              return <tr key={task._id}>
                <td><div className="mentor-intern-cell"><span className="mentor-initials">{initials}</span><span><b>{internName}</b><small>{task.internId?.userId?.email || 'Assigned intern'}</small></span></div></td>
                <td><b className="mentor-task-title">{task.title || 'Untitled task'}</b><small className="mentor-task-description">{task.taskCode || 'Internship task'}</small></td>
                <td><span className={`mentor-priority ${priority}`}>{task.priority || 'MEDIUM'}</span></td>
                <td className="mentor-date">{formatDate(task.dueDate)}</td>
                <td><span className={`mentor-status ${statusClass(task.status)}`}><i />{STATUS_LABELS[task.status] || 'Assigned'}</span></td>
              </tr>
            })}
          </tbody></table></div>
        )}
      </section>
      <p className="mentor-dashboard-footnote">Dashboard figures are calculated from tasks returned by your mentor account.</p>
    </div>
  )
}
