import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, BriefcaseBusiness, Clock3, GraduationCap, Plus, Users } from 'lucide-react'
import { api } from '../api/client'

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
  : '—'

export default function OrganizationAdminDashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [organization, setOrganization] = useState(null)
  const [announcements, setAnnouncements] = useState([])
  const [announcementOpen, setAnnouncementOpen] = useState(false)
  const [announcementSaving, setAnnouncementSaving] = useState(false)
  const [announcementError, setAnnouncementError] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/admin/organization/dashboard'),
      api.get('/admin/organization-profile'),
      api.get('/admin/organization/announcements')
    ])
      .then(([dashboard, profile, announcementData]) => {
        setData(dashboard)
        setOrganization(profile.organization)
        setAnnouncements(announcementData.announcements)
      })
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="admin-alert">{error}</div>
  if (!data || !organization) return <div className="admin-state"><span className="spin" /></div>

  const stats = [
    { label: 'Internship Openings', value: data.stats.openings, note: 'Created by your organization', icon: BriefcaseBusiness, color: 'violet' },
    { label: 'Applications', value: data.stats.applications, note: 'Across all internship listings', icon: Users, color: 'indigo' },
    { label: 'Needs Review', value: data.stats.pendingApplications, note: 'Applications awaiting a decision', icon: Clock3, color: 'sky' },
    { label: 'Active Interns', value: data.stats.interns, note: 'Currently placed interns', icon: GraduationCap, color: 'blue' }
  ]

  const postAnnouncement = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setAnnouncementSaving(true)
    setAnnouncementError('')
    try {
      const { announcement } = await api.post('/admin/organization/announcements', {
        body: {
          title: form.elements.title.value,
          message: form.elements.message.value,
          audience: form.elements.audience.value,
          priority: form.elements.priority.value
        }
      })
      setAnnouncements((items) => [announcement, ...items].slice(0, 10))
      setAnnouncementOpen(false)
    } catch (err) {
      setAnnouncementError(err.message)
    } finally {
      setAnnouncementSaving(false)
    }
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Welcome, {organization.name}</h1>
          <p>Manage your internship opportunities and applicant pipeline.</p>
        </div>
        <button className="admin-primary" onClick={() => navigate('/admin/organization/internships?create=1')}>
          <Plus size={16} /> Post Internship
        </button>
      </div>

      <section className="admin-stats">
        {stats.map(({ label, value, note, icon: Icon, color }) => (
          <article className="admin-stat" key={label}>
            <span className={`admin-stat-icon ${color}`}><Icon size={22} /></span>
            <div><p>{label}</p><strong>{value}</strong><small>{note}</small></div>
          </article>
        ))}
      </section>

      <section className="oa-dashboard-grid">
        <article className="admin-panel oa-openings-panel">
          <div className="admin-panel-head">
            <h2>Recent Internships</h2>
            <button onClick={() => navigate('/admin/organization/internships')}>View all <ArrowRight size={14} /></button>
          </div>
          {data.recentOpenings.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Internship</th><th>Applications</th><th>Seats</th><th>Status</th><th>Posted</th></tr></thead>
                <tbody>{data.recentOpenings.map((opening) => (
                  <tr key={opening.id}>
                    <td><div className="oa-opening-name"><strong>{opening.title}</strong><small>{opening.domain}</small></div></td>
                    <td>{opening.applicationCount}</td>
                    <td>{opening.availableSeats}/{opening.totalSeats}</td>
                    <td><span className={`oa-status oa-status-${opening.status.toLowerCase()}`}>{opening.status}</span></td>
                    <td>{formatDate(opening.createdAt)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <div className="admin-empty-panel">No internships posted yet. Create your first opening to start receiving applications.</div>}
        </article>

        <article className="admin-panel oa-quick-panel">
          <h2>Quick Actions</h2>
          <div className="quick-grid">
            <button onClick={() => navigate('/admin/organization/internships?create=1')}>
              <span><Plus size={23} /></span><strong>Post Internship</strong>
            </button>
            <button onClick={() => navigate('/admin/organization/applications')}>
              <span><Users size={23} /></span><strong>Review Applications</strong>
            </button>
          </div>
          <div className="oa-org-details">
            <span className="org-logo">{organization.name[0]}</span>
            <div><strong>{organization.name}</strong><small>{organization.code} · {organization.industry || 'Organization'}</small></div>
          </div>
        </article>
      </section>

      <section className="admin-panel oa-announcement-panel">
        <div className="admin-panel-head">
          <h2><Bell size={16} /> Announcements</h2>
          <button className="admin-primary" onClick={() => setAnnouncementOpen(true)}><Plus size={15} /> New announcement</button>
        </div>
        {announcements.length ? (
          <div className="oa-announcement-list">
            {announcements.slice(0, 4).map((announcement) => (
              <article key={announcement._id}>
                <div><strong>{announcement.title}</strong><span className={`oa-priority oa-priority-${announcement.priority.toLowerCase()}`}>{announcement.priority}</span></div>
                <p>{announcement.message}</p>
                <small>{announcement.audience} · {formatDate(announcement.publishAt)}</small>
              </article>
            ))}
          </div>
        ) : <div className="admin-empty-panel">No announcements published yet.</div>}
      </section>

      {announcementOpen && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setAnnouncementOpen(false)}>
        <form className="admin-modal" onSubmit={postAnnouncement}>
          <div className="admin-modal-head">
            <div><h2>Post Announcement</h2><p>Share an update with people in your organization.</p></div>
            <button type="button" aria-label="Close form" onClick={() => setAnnouncementOpen(false)}>×</button>
          </div>
          {announcementError && <div className="admin-alert">{announcementError}</div>}
          <div className="admin-form-grid">
            <label className="wide">Title<input name="title" required maxLength={140} placeholder="Important update" /></label>
            <label className="wide">Message<textarea name="message" rows="4" required maxLength={3000} placeholder="Write your announcement..." /></label>
            <label>Audience<select name="audience"><option value="ALL">Everyone</option><option value="INTERNS">Interns</option><option value="MENTORS">Mentors</option><option value="ADMINS">Admins</option></select></label>
            <label>Priority<select name="priority"><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="LOW">Low</option></select></label>
          </div>
          <div className="admin-modal-actions">
            <button type="button" className="admin-secondary" onClick={() => setAnnouncementOpen(false)}>Cancel</button>
            <button className="admin-primary" disabled={announcementSaving}>{announcementSaving ? 'Publishing...' : 'Publish'}</button>
          </div>
        </form>
      </div>}
    </>
  )
}
