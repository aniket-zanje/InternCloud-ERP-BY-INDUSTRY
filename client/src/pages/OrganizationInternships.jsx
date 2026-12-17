import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BriefcaseBusiness, Plus, Search, Trash2 } from 'lucide-react'
import { api } from '../api/client'

const dateValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : ''
const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
  : '—'
const emptyForm = {
  title: '', domain: '', description: '', requiredSkills: '', durationWeeks: '12',
  startDate: '', endDate: '', totalSeats: '1', stipendType: 'UNPAID',
  stipendAmount: '', status: 'OPEN'
}

export default function OrganizationInternships() {
  const location = useLocation()
  const navigate = useNavigate()
  const [openings, setOpenings] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [formOpen, setFormOpen] = useState(location.search.includes('create=1'))
  const [editing, setEditing] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const { openings: rows } = await api.get('/admin/organization/openings')
      setOpenings(rows)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api.get('/admin/organization/openings')
      .then(({ openings: rows }) => {
        if (active) setOpenings(rows)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (location.search.includes('create=1')) {
      navigate(location.pathname, { replace: true })
    }
  }, [location.search, location.pathname, navigate])

  const visible = useMemo(() => openings.filter((opening) => {
    const matchesStatus = statusFilter === 'ALL' || opening.status === statusFilter
    const text = `${opening.title} ${opening.domain}`.toLowerCase()
    return matchesStatus && text.includes(search.trim().toLowerCase())
  }), [openings, search, statusFilter])

  const startCreate = () => {
    setEditing(null)
    setFormData(emptyForm)
    setError('')
    setFormOpen(true)
  }

  const startEdit = (opening) => {
    setEditing(opening)
    setFormData({
      title: opening.title,
      domain: opening.domain,
      description: opening.description || '',
      requiredSkills: (opening.requiredSkills || []).join(', '),
      durationWeeks: String(opening.durationWeeks || 12),
      startDate: dateValue(opening.startDate),
      endDate: dateValue(opening.endDate),
      totalSeats: String(opening.totalSeats ?? 1),
      stipendType: opening.stipendType || 'UNPAID',
      stipendAmount: opening.stipendAmount == null ? '' : String(opening.stipendAmount),
      status: opening.status || 'DRAFT'
    })
    setError('')
    setFormOpen(true)
  }

  const updateField = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    const body = {
      ...formData,
      durationWeeks: Number(formData.durationWeeks),
      totalSeats: Number(formData.totalSeats),
      stipendAmount: formData.stipendAmount === '' ? undefined : Number(formData.stipendAmount),
      requiredSkills: formData.requiredSkills.split(',').map((skill) => skill.trim()).filter(Boolean)
    }
    try {
      if (editing) await api.put(`/admin/organization/openings/${editing.id}`, { body })
      else await api.post('/admin/organization/openings', { body })
      setFormOpen(false)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteOpening = async (opening) => {
    if (!window.confirm(`Delete "${opening.title}"? Openings with applications must be closed instead.`)) return
    setError('')
    try {
      await api.delete(`/admin/organization/openings/${opening.id}`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <div className="admin-heading compact">
        <div><h1>Internships</h1><p>Create openings and manage the roles your organization has posted.</p></div>
        <button className="admin-primary" onClick={startCreate}><Plus size={16} /> Post Internship</button>
      </div>
      {error && !formOpen && <div className="admin-alert">{error}</div>}
      <section className="admin-panel manage-panel">
        <div className="admin-toolbar">
          <label className="manage-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search internships..." /></label>
          <div className="oa-filters">
            <label htmlFor="opening-status">Status</label>
            <select id="opening-status" className="status-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {['ALL', 'OPEN', 'DRAFT', 'CLOSED', 'CANCELLED'].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="admin-state"><span className="spin" /></div> : visible.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table management-table oa-internships-table">
              <thead><tr><th>Internship</th><th>Applications</th><th>Seats</th><th>Duration</th><th>Period</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{visible.map((opening) => (
                <tr key={opening.id}>
                  <td><div className="oa-opening-name"><strong>{opening.title}</strong><small>{opening.domain}</small></div></td>
                  <td>{opening.applicationCount}</td>
                  <td>{opening.availableSeats}/{opening.totalSeats}</td>
                  <td>{opening.durationWeeks} weeks</td>
                  <td>{formatDate(opening.startDate)} – {formatDate(opening.endDate)}</td>
                  <td><span className={`oa-status oa-status-${opening.status.toLowerCase()}`}>{opening.status}</span></td>
                  <td><div className="oa-row-actions"><button className="admin-secondary" onClick={() => startEdit(opening)}>Edit</button><button className="oa-delete" aria-label={`Delete ${opening.title}`} onClick={() => deleteOpening(opening)}><Trash2 size={15} /></button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="admin-empty-panel"><BriefcaseBusiness size={24} /><p>{search || statusFilter !== 'ALL' ? 'No internships match these filters.' : 'No internships yet. Post an opening to start receiving applications.'}</p></div>}
      </section>

      {formOpen && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setFormOpen(false)}>
        <form className="admin-modal" onSubmit={submit}>
          <div className="admin-modal-head">
            <div><h2>{editing ? 'Edit Internship' : 'Post Internship'}</h2><p>Share the role details with prospective applicants.</p></div>
            <button type="button" aria-label="Close form" onClick={() => setFormOpen(false)}>×</button>
          </div>
          {error && <div className="admin-alert">{error}</div>}
          <div className="admin-form-grid">
            <label>Internship title<input name="title" value={formData.title} onChange={updateField} required maxLength={120} placeholder="Frontend Developer Intern" /></label>
            <label>Domain<input name="domain" value={formData.domain} onChange={updateField} required maxLength={80} placeholder="Full Stack Development" /></label>
            <label className="wide">Description<textarea name="description" value={formData.description} onChange={updateField} rows="4" placeholder="Describe the role, responsibilities, and learning outcomes." /></label>
            <label className="wide">Required skills<input name="requiredSkills" value={formData.requiredSkills} onChange={updateField} placeholder="React, JavaScript, CSS (comma separated)" /></label>
            <label>Duration (weeks)<input name="durationWeeks" type="number" min="1" value={formData.durationWeeks} onChange={updateField} required /></label>
            <label>Total seats<input name="totalSeats" type="number" min="1" value={formData.totalSeats} onChange={updateField} required /></label>
            <label>Start date<input name="startDate" type="date" value={formData.startDate} onChange={updateField} /></label>
            <label>End date<input name="endDate" type="date" value={formData.endDate} onChange={updateField} /></label>
            <label>Stipend type<select name="stipendType" value={formData.stipendType} onChange={updateField}><option value="UNPAID">Unpaid</option><option value="PAID">Paid</option><option value="PERFORMANCE_BASED">Performance based</option></select></label>
            <label>Stipend amount<input name="stipendAmount" type="number" min="0" value={formData.stipendAmount} onChange={updateField} placeholder="Optional" /></label>
            <label>Status<select name="status" value={formData.status} onChange={updateField}><option value="OPEN">Open to applications</option><option value="DRAFT">Draft</option><option value="CLOSED">Closed</option><option value="CANCELLED">Cancelled</option></select></label>
          </div>
          <div className="admin-modal-actions">
            <button type="button" className="admin-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="admin-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Publish Internship'}</button>
          </div>
        </form>
      </div>}
    </>
  )
}
