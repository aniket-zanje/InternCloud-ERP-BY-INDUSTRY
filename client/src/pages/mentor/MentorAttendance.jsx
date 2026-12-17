import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, assetUrl } from '../../api/client'
import './MentorAttendance.css'

const getTodayKey = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

const dateLabel = (key) => new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', {
  weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
})

const dateKeyFromRecord = (value) => {
  const date = new Date(value)
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

const getName = (intern) => intern?.userId?.fullName || intern?.fullName || intern?.userId?.email || 'Intern'
const getInitials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'IN'

export default function MentorAttendance() {
  const [interns, setInterns] = useState([])
  const [today, setToday] = useState(getTodayKey())
  const [records, setRecords] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Keep the date automatic; it rolls over at midnight without a manual date picker.
  useEffect(() => {
    const timer = window.setInterval(() => setToday(getTodayKey()), 30 * 1000)
    return () => window.clearInterval(timer)
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.get('/mentor/interns')
      const list = Array.isArray(data.interns) ? data.interns : []
      setInterns(list)

      const attendanceResults = await Promise.allSettled(
        list.map(async (intern) => {
          const response = await api.get(`/attendance/intern/${intern._id}`)
          const rows = Array.isArray(response.attendance) ? response.attendance : []
          const todayRecord = rows.find((row) => dateKeyFromRecord(row.attendanceDate) === getTodayKey())
          return [intern._id, todayRecord || null]
        })
      )

      const nextRecords = {}
      attendanceResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          nextRecords[result.value[0]] = result.value[1]
        } else {
          nextRecords[list[index]._id] = { loadError: true }
        }
      })
      setRecords(nextRecords)
    } catch (e) {
      setError(e.message || 'Unable to load your assigned interns.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  // When the automatic date rolls over at midnight, fetch today's records again.
  useEffect(() => {
    if (!interns.length) return
    let active = true
    Promise.allSettled(interns.map(async (intern) => {
      const response = await api.get(`/attendance/intern/${intern._id}`)
      const rows = Array.isArray(response.attendance) ? response.attendance : []
      const record = rows.find((row) => dateKeyFromRecord(row.attendanceDate) === today)
      return [intern._id, record || null]
    })).then((results) => {
      if (!active) return
      const next = {}
      results.forEach((result, index) => {
        next[interns[index]._id] = result.status === 'fulfilled' ? result.value[1] : { loadError: true }
      })
      setRecords(next)
    })
    return () => { active = false }
  }, [today])

  const filteredInterns = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return interns
    return interns.filter((intern) => {
      const name = getName(intern).toLowerCase()
      const email = (intern.userId?.email || intern.email || '').toLowerCase()
      const domain = (intern.domain || intern.department || '').toLowerCase()
      return name.includes(q) || email.includes(q) || domain.includes(q)
    })
  }, [interns, search])

  const markedCount = interns.filter((intern) => records[intern._id] && !records[intern._id].loadError).length
  const presentCount = interns.filter((intern) => records[intern._id]?.status === 'PRESENT').length
  const absentCount = interns.filter((intern) => records[intern._id]?.status === 'ABSENT').length

  const markAttendance = async (intern, status) => {
    const internId = intern._id
    if (savingId || records[internId]) return
    if (intern.internshipStatus && intern.internshipStatus !== 'ACTIVE') {
      setError(`${getName(intern)} is not an active intern. Attendance cannot be marked.`)
      return
    }

    setError('')
    setMessage('')
    setSavingId(internId)
    try {
      const response = await api.post('/attendance', {
        body: {
          internId,
          attendanceDate: today,
          status,
          remarks: ''
        }
      })
      const saved = response.attendance || {
        _id: `local-${internId}-${today}`,
        internId,
        attendanceDate: `${today}T00:00:00.000Z`,
        status
      }
      setRecords((current) => ({ ...current, [internId]: saved }))
      setMessage(`${getName(intern)} marked ${status.toLowerCase()} successfully.`)
    } catch (e) {
      if (e.status === 409) {
        // Another tab/user may have marked it; reload the saved record from the server.
        try {
          const response = await api.get(`/attendance/intern/${internId}`)
          const rows = Array.isArray(response.attendance) ? response.attendance : []
          const saved = rows.find((row) => dateKeyFromRecord(row.attendanceDate) === today)
          if (saved) setRecords((current) => ({ ...current, [internId]: saved }))
          else setError(e.message || 'Attendance already exists for today.')
        } catch {
          setError(e.message || 'Attendance already exists for today.')
        }
      } else {
        setError(e.message || 'Unable to save attendance.')
      }
    } finally {
      setSavingId('')
    }
  }

  if (loading) {
    return <main className="mentor-attendance"><div className="ma-loading"><span className="ma-loader" />Loading assigned interns and today’s attendance…</div></main>
  }

  return (
    <main className="mentor-attendance">
      <header className="ma-page-header">
        <div>
          <span className="ma-eyebrow">MENTOR WORKSPACE</span>
          <h1>Daily Attendance</h1>
          <p>Mark each assigned intern present or absent for today.</p>
        </div>
        <div className="ma-date-badge">
          <span className="ma-date-icon">▦</span>
          <div><small>ATTENDANCE DATE</small><strong>{dateLabel(today)}</strong><em>Automatically updated</em></div>
        </div>
      </header>

      <section className="ma-summary-strip" aria-label="Attendance summary">
        <div className="ma-summary-item"><span className="ma-summary-icon ma-total-icon">👥</span><div><small>Assigned interns</small><strong>{interns.length}</strong></div></div>
        <div className="ma-summary-item"><span className="ma-summary-icon ma-present-icon">✓</span><div><small>Present today</small><strong>{presentCount}</strong></div></div>
        <div className="ma-summary-item"><span className="ma-summary-icon ma-absent-icon">×</span><div><small>Absent today</small><strong>{absentCount}</strong></div></div>
        <div className="ma-summary-item"><span className="ma-summary-icon ma-pending-icon">◷</span><div><small>Not marked</small><strong>{Math.max(interns.length - markedCount, 0)}</strong></div></div>
      </section>

      {error && <div className="ma-alert ma-alert-error" role="alert">{error}</div>}
      {message && <div className="ma-alert ma-alert-success" role="status">{message}</div>}

      <section className="ma-roster-card">
        <div className="ma-roster-header">
          <div><h2>My Interns</h2><p>Choose an attendance status beside each intern’s name.</p></div>
          <label className="ma-search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search interns..." aria-label="Search interns" /></label>
        </div>

        {!interns.length ? (
          <div className="ma-empty-state"><div className="ma-empty-symbol">♧</div><h3>No assigned interns yet</h3><p>Interns assigned to your mentor account will appear here.</p></div>
        ) : !filteredInterns.length ? (
          <div className="ma-empty-state"><h3>No matching interns</h3><p>Try another name, email, or domain.</p></div>
        ) : (
          <div className="ma-intern-list">
            {filteredInterns.map((intern) => {
              const name = getName(intern)
              const record = records[intern._id]
              const isSaved = Boolean(record && !record.loadError)
              const isActive = !intern.internshipStatus || intern.internshipStatus === 'ACTIVE'
              const photo = intern.userId?.profileImage || intern.profileImage
              return (
                <article className="ma-intern-row" key={intern._id}>
                  <div className="ma-intern-identity">
                    {photo ? <img className="ma-avatar" src={assetUrl(photo)} alt="" /> : <div className="ma-avatar ma-avatar-fallback">{getInitials(name)}</div>}
                    <div className="ma-intern-copy">
                      <strong>{name}</strong>
                      <span>{intern.userId?.email || intern.email || 'Email not available'}</span>
                      <small>{intern.domain || intern.department || 'Intern'}{!isActive ? ' · Inactive' : ''}</small>
                    </div>
                  </div>

                  <div className="ma-row-action">
                    {record?.loadError ? (
                      <span className="ma-row-note ma-row-error">Could not load status</span>
                    ) : isSaved ? (
                      <div className="ma-saved-status">
                        <span className={`ma-status-pill ${record.status === 'PRESENT' ? 'ma-pill-present' : record.status === 'ABSENT' ? 'ma-pill-absent' : 'ma-pill-other'}`}>
                          <span /> {record.status.replace('_', ' ')}
                        </span>
                        <small>Saved for today</small>
                      </div>
                    ) : (
                      <>
                        <button type="button" className="ma-action-btn ma-action-present" disabled={!isActive || savingId === intern._id || Boolean(savingId)} onClick={() => markAttendance(intern, 'PRESENT')}>
                          {savingId === intern._id ? <span className="ma-button-spinner" /> : <span>✓</span>} Present
                        </button>
                        <button type="button" className="ma-action-btn ma-action-absent" disabled={!isActive || savingId === intern._id || Boolean(savingId)} onClick={() => markAttendance(intern, 'ABSENT')}>
                          {savingId === intern._id ? <span className="ma-button-spinner" /> : <span>×</span>} Absent
                        </button>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <footer className="ma-roster-footer"><span>Today’s attendance</span><strong>{markedCount} of {interns.length} marked</strong></footer>
      </section>
    </main>
  )
}
