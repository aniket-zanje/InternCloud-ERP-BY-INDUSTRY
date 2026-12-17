import { useEffect, useState } from 'react'
import { Copy, GraduationCap, Mail, KeyRound } from 'lucide-react'
import { api } from '../api/client'

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
  : '—'

export default function OrganizationActiveApplicants() {
  const [applicants, setApplicants] = useState([])
  const [credentials, setCredentials] = useState({})
  const [loadingId, setLoadingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState('')

  useEffect(() => {
    let active = true
    api.get('/admin/organization/active-applicants')
      .then(({ applicants: records }) => {
        if (active) setApplicants(records)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const loadCredentials = async (applicant) => {
    setLoadingId(applicant.applicationId)
    setError('')
    try {
      const { credentials: access } = await api.post(`/admin/organization/applications/${applicant.applicationId}/credentials`)
      setCredentials((current) => ({ ...current, [applicant.applicationId]: access }))
      setApplicants((current) => current.map((item) => item.applicationId === applicant.applicationId
        ? { ...item, studentId: access.studentId, hasCredentials: true }
        : item))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingId('')
    }
  }

  const copyCredentials = async (applicant) => {
    const access = credentials[applicant.applicationId]
    if (!access) return
    try {
      await navigator.clipboard.writeText(`Student ID: ${access.studentId}\nPassword: ${access.password}`)
      setCopiedId(applicant.applicationId)
    } catch {
      setError('Could not copy credentials. Select and copy them manually.')
    }
  }

  const emailHref = (applicant) => {
    const access = credentials[applicant.applicationId]
    if (!access) return ''
    const subject = `Your ${applicant.internship?.title || 'internship'} application was accepted`
    const body = [
      `Hello ${applicant.name},`,
      '',
      `Your application for ${applicant.internship?.title || 'the internship'} has been accepted.`,
      `Student ID: ${access.studentId}`,
      `Password: ${access.password}`,
      '',
      'Sign in to InternCloud using your student ID or email and the password above.'
    ].join('\n')
    return `mailto:${encodeURIComponent(applicant.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <>
      <div className="admin-heading compact">
        <div><h1>Active Applicants</h1><p>Accepted applicants, their internship placement, and account access.</p></div>
      </div>
      {error && <div className="admin-alert">{error}</div>}
      <section className="admin-panel manage-panel">
        <div className="admin-toolbar oa-active-toolbar">
          <strong>{applicants.length} active {applicants.length === 1 ? 'applicant' : 'applicants'}</strong>
          <span>Credentials are encrypted in storage and only shown to organization admins.</span>
        </div>
        {loading ? <div className="admin-state"><span className="spin" /></div> : applicants.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table management-table oa-active-applicants-table">
              <thead><tr><th>Applicant</th><th>Student ID</th><th>Internship record</th><th>Period</th><th>Access</th><th>Email</th></tr></thead>
              <tbody>{applicants.map((applicant) => {
                const access = credentials[applicant.applicationId]
                const intern = applicant.intern
                return (
                  <tr key={applicant.applicationId}>
                    <td>
                      <div className="oa-active-applicant">
                        <span className="user-avatar">{applicant.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                        <div><strong>{applicant.name}</strong><small>{applicant.email}</small></div>
                      </div>
                    </td>
                    <td>{access?.studentId || applicant.studentId
                      ? <code className="oa-student-id">{access?.studentId || applicant.studentId}</code>
                      : <span className="oa-muted">Not generated</span>}</td>
                    <td><div className="oa-opening-name"><strong>{applicant.internship?.title || 'Internship record unavailable'}</strong><small>{applicant.internship?.domain || ''}</small></div></td>
                    <td>
                      {formatDate(intern?.startDate || applicant.internship?.startDate)}
                      {' – '}
                      {formatDate(intern?.endDate || applicant.internship?.endDate)}
                      <small className="oa-cell-subtitle">{intern?.internshipStatus || 'ACTIVE'}{applicant.internship?.durationWeeks ? ` · ${applicant.internship.durationWeeks} weeks` : ''}</small>
                    </td>
                    <td>
                      {access ? (
                        <div className="oa-active-credentials">
                          <span><small>Password</small><code>{access.password}</code></span>
                          <button className="oa-copy-button" onClick={() => copyCredentials(applicant)} aria-label={`Copy credentials for ${applicant.name}`}><Copy size={14} />{copiedId === applicant.applicationId ? 'Copied' : 'Copy'}</button>
                        </div>
                      ) : (
                        <button className="admin-secondary oa-credential-button" disabled={loadingId === applicant.applicationId} onClick={() => loadCredentials(applicant)}>
                          <KeyRound size={14} />{loadingId === applicant.applicationId ? 'Loading...' : applicant.hasCredentials ? 'View credentials' : 'Generate login'}
                        </button>
                      )}
                    </td>
                    <td>
                      {access
                        ? <a className="oa-email-student" href={emailHref(applicant)}><Mail size={14} /> Email student</a>
                        : <span className="oa-muted">View credentials first</span>}
                    </td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
        ) : <div className="admin-empty-panel"><GraduationCap size={24} /><p>Accepted applicants will appear here with their internship and account details.</p></div>}
      </section>
    </>
  )
}
