import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, Search, X } from 'lucide-react'
import { api } from '../api/client'

const STAGES = [
  ['ALL', 'All applications'],
  ['SUBMITTED', 'New'],
  ['UNDER_REVIEW', 'Under review'],
  ['SHORTLISTED', 'Shortlisted'],
  ['SELECTED', 'Accepted']
]
const STATUS_LABELS = {
  DRAFT: 'Draft',
  SUBMITTED: 'New',
  UNDER_REVIEW: 'Under review',
  SHORTLISTED: 'Shortlisted',
  SELECTED: 'Accepted',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn'
}
const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
  : '—'

export default function OrganizationApplications() {
  const [applications, setApplications] = useState([])
  const [openings, setOpenings] = useState([])
  const [stage, setStage] = useState('ALL')
  const [openingId, setOpeningId] = useState('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [newCredentials, setNewCredentials] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      api.get('/admin/organization/applications'),
      api.get('/admin/organization/openings')
    ])
      .then(([applicationData, openingData]) => {
        if (!active) return
        setApplications(applicationData.applications)
        setOpenings(openingData.openings)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const counts = useMemo(() => applications.reduce((result, application) => {
    result.ALL += 1
    result[application.applicationStatus] = (result[application.applicationStatus] || 0) + 1
    return result
  }, { ALL: 0 }), [applications])

  const visible = useMemo(() => applications.filter((application) => {
    const matchesStage = stage === 'ALL' || application.applicationStatus === stage
    const matchesOpening = openingId === 'ALL' || String(application.openingId?._id) === openingId
    const text = `${application.candidateId?.fullName || ''} ${application.candidateId?.email || ''} ${application.openingId?.title || ''}`.toLowerCase()
    return matchesStage && matchesOpening && text.includes(search.trim().toLowerCase())
  }), [applications, stage, openingId, search])

  const changeStatus = async (application, status) => {
    if (status === 'SELECTED' && !window.confirm(`Accept ${application.candidateId?.fullName || 'this applicant'}? Their existing password will be replaced with generated login credentials.`)) return
    if (status === 'REJECTED' && !window.confirm('Reject this application and permanently remove it from the application list?')) return
    setBusyId(String(application._id))
    setError('')
    try {
      const result = await api.put(`/admin/organization/applications/${application._id}/status`, {
        body: { status }
      })
      if (result.deleted) {
        setApplications((items) => items.filter((item) => item._id !== result.applicationId))
        return
      }
      setApplications((items) => items.map((item) => item._id === result.application._id ? { ...item, ...result.application } : item))
      if (result.credentials) {
        setNewCredentials({
          ...result.credentials,
          name: application.candidateId?.fullName,
          email: application.candidateId?.email,
          internship: application.openingId?.title
        })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  const copyNewCredentials = async () => {
    try {
      await navigator.clipboard.writeText(`Student ID: ${newCredentials.studentId}\nPassword: ${newCredentials.password}`)
      setCopied(true)
    } catch {
      setError('Could not copy credentials. Select and copy them manually.')
    }
  }

  return (
    <>
      <div className="admin-heading compact">
        <div><h1>Applications</h1><p>Review candidates and move applications through your hiring pipeline.</p></div>
      </div>
      {error && <div className="admin-alert">{error}</div>}
      <section className="admin-panel manage-panel">
        <div className="oa-stage-tabs" role="tablist" aria-label="Filter applications by stage">
          {STAGES.map(([value, label]) => (
            <button type="button" role="tab" aria-selected={stage === value} className={stage === value ? 'active' : ''} key={value} onClick={() => setStage(value)}>
              {label}<span>{value === 'ALL' ? counts.ALL : counts[value] || 0}</span>
            </button>
          ))}
        </div>
        <div className="admin-toolbar oa-application-toolbar">
          <label className="manage-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidates or roles..." /></label>
          <select aria-label="Filter by internship" className="status-select" value={openingId} onChange={(event) => setOpeningId(event.target.value)}>
            <option value="ALL">All internships</option>
            {openings.map((opening) => <option value={opening.id} key={opening.id}>{opening.title}</option>)}
          </select>
        </div>
        {loading ? <div className="admin-state"><span className="spin" /></div> : visible.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table management-table oa-applications-table">
              <thead><tr><th>Applicant</th><th>Internship</th><th>Applied</th><th>Resume</th><th>Status</th><th>Review</th></tr></thead>
              <tbody>{visible.map((application) => (
                <tr key={application._id}>
                  <td><div className="oa-applicant"><span className="user-avatar">{(application.candidateId?.fullName || '?').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><strong>{application.candidateId?.fullName || 'Candidate'}</strong><small>{application.candidateId?.email || '—'}</small></div></div></td>
                  <td><div className="oa-opening-name"><strong>{application.openingId?.title || 'Internship removed'}</strong><small>{application.openingId?.domain || ''}</small></div></td>
                  <td>{formatDate(application.createdAt)}</td>
                  <td>{application.resumeUrl ? <a className="oa-resume-link" href={application.resumeUrl} target="_blank" rel="noreferrer">View resume</a> : '—'}</td>
                  <td><span className={`oa-status oa-status-${application.applicationStatus.toLowerCase()}`}>{STATUS_LABELS[application.applicationStatus] || application.applicationStatus}</span></td>
                  <td>
                    {application.applicationStatus === 'SELECTED' ? <Link className="oa-resume-link" to="/admin/organization/active-applicants">View active record</Link>
                      : application.applicationStatus === 'WITHDRAWN' ? <span className="oa-muted">Withdrawn</span> : (
                      <div className="oa-review-actions">
                        <button className="oa-accept" disabled={!!busyId} onClick={() => changeStatus(application, 'SELECTED')} aria-label={`Accept ${application.candidateId?.fullName || 'application'}`}><Check size={15} /> Accept</button>
                        <button className="oa-reject" disabled={!!busyId} onClick={() => changeStatus(application, 'REJECTED')} aria-label={`Reject ${application.candidateId?.fullName || 'application'}`}><X size={15} /> Reject</button>
                        {application.applicationStatus === 'SUBMITTED' && <button className="oa-review" disabled={!!busyId} onClick={() => changeStatus(application, 'UNDER_REVIEW')}>Review</button>}
                        {application.applicationStatus === 'UNDER_REVIEW' && <button className="oa-review" disabled={!!busyId} onClick={() => changeStatus(application, 'SHORTLISTED')}>Shortlist</button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="admin-empty-panel">{stage === 'ALL' ? 'No applications received yet.' : `No ${STATUS_LABELS[stage]?.toLowerCase() || 'matching'} applications.`}</div>}
      </section>

      {newCredentials && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setNewCredentials(null)}>
        <section className="admin-modal oa-credentials-modal">
          <div className="admin-modal-head">
            <div><h2>Applicant accepted</h2><p>Share these generated login credentials with {newCredentials.name || 'the applicant'}.</p></div>
            <button type="button" aria-label="Close credentials" onClick={() => setNewCredentials(null)}>×</button>
          </div>
          <div className="oa-credential-summary">
            <span>Internship</span><strong>{newCredentials.internship}</strong>
            <span>Login ID</span><code>{newCredentials.studentId}</code>
            <span>Password</span><code>{newCredentials.password}</code>
          </div>
          <p className="oa-credential-note">The applicant can sign in using this ID or their email. The password is encrypted in storage and can be viewed by an organization admin.</p>
          <div className="admin-modal-actions">
            <button className="admin-secondary" onClick={copyNewCredentials}><Copy size={14} />{copied ? 'Copied' : 'Copy credentials'}</button>
            <button className="admin-primary" onClick={() => setNewCredentials(null)}>Done</button>
          </div>
        </section>
      </div>}
    </>
  )
}
