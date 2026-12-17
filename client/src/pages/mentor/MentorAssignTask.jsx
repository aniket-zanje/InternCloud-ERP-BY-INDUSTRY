import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, CalendarDays, CheckCircle2, ClipboardList,
  Clock3, FileText, Flag, Sparkles, Users,
} from 'lucide-react'
import { api } from '../../api/client'
import './MentorAssignTask.css'

const DOMAINS = ['Web design', 'Android', 'AI', 'Desktop Application', 'Other']
const MODES = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
]

const localToday = () => {
  const d = new Date()
  const offset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offset).toISOString().slice(0, 10)
}

export default function MentorAssignTask() {
  const [interns, setInterns] = useState([])
  const [loadingInterns, setLoadingInterns] = useState(true)
  const [internError, setInternError] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [form, setForm] = useState({
    internId: '', title: '', description: '', priority: 'MEDIUM',
    frequency: 'ONCE', assignedDate: localToday(), dueDate: '',
  })

  // ---- AI auto-assign state ----
  const [aiBusy, setAiBusy] = useState(false)
  const [aiMessage, setAiMessage] = useState(null)
  const [aiDomain, setAiDomain] = useState('Web design')
  const [aiMode, setAiMode] = useState('EASY')

  useEffect(() => {
    let alive = true
    api.get('/mentor/interns')
      .then(data => {
        if (alive) {
          const active = (data.interns || []).filter(
            i => i.internshipStatus === 'ACTIVE'
          )
          setInterns(active)
        }
      })
      .catch(error => {
        if (alive) setInternError(error.message || 'Unable to load your assigned interns.')
      })
      .finally(() => { if (alive) setLoadingInterns(false) })
    return () => { alive = false }
  }, [])

  const selectedIntern = useMemo(
    () => interns.find(i => i._id === form.internId),
    [interns, form.internId]
  )

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }))

  // ---- Manual assignment (unchanged) ----
  async function submit(event) {
    event.preventDefault()
    setMessage(null)
    if (!form.internId) return setMessage({ type: 'error', text: 'Please select an active intern before assigning the task.' })
    if (form.dueDate < form.assignedDate) return setMessage({ type: 'error', text: 'Due date cannot be earlier than the assigned date.' })

    setBusy(true)
    try {
      await api.post('/tasks', {
        body: {
          internId: form.internId,
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          frequency: form.frequency,
          assignedDate: form.assignedDate,
          dueDate: form.dueDate,
        },
      })
      setMessage({
        type: 'success',
        text: `Task assigned successfully to ${selectedIntern?.userId?.fullName || 'the selected intern'}. It will appear in their Tasks page.`,
      })
      setForm(current => ({
        ...current, title: '', description: '', priority: 'MEDIUM',
        frequency: 'ONCE', assignedDate: localToday(), dueDate: '',
      }))
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Task could not be assigned. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  // ---- AI auto-assign (to ALL active interns) ----
  async function aiAssign(event) {
    event.preventDefault()
    setAiMessage(null)

    if (!aiDomain) {
      return setAiMessage({ type: 'error', text: 'Please select a domain.' })
    }
    if (!aiMode) {
      return setAiMessage({ type: 'error', text: 'Please select a difficulty mode.' })
    }
    if (!interns.length) {
      return setAiMessage({ type: 'error', text: 'No active interns available to assign the task to.' })
    }

    setAiBusy(true)
    try {
      const result = await api.post('/tasks/ai-assign-all', {
        body: {
          domain: aiDomain,
          mode: aiMode,
        },
      })

      const count = result?.count ?? interns.length
      setAiMessage({
        type: 'success',
        text: `AI task "${result?.task?.title || 'Generated task'}" (${aiMode}) assigned to ${count} active intern${count === 1 ? '' : 's'}.`,
      })
    } catch (error) {
      setAiMessage({ type: 'error', text: error.message || 'AI could not generate a task. Please try again.' })
    } finally {
      setAiBusy(false)
    }
  }

  return (
    <div className="mentor-assign-page">
      <header className="ma-hero">
        <div className="ma-hero-copy">
          <span className="ma-eyebrow"><ClipboardList size={15} /> TASK MANAGEMENT</span>
          <h2>Assign a new task</h2>
          <p>Create a clear task, choose an intern and set a deadline. The task will be added to the selected intern’s dashboard.</p>
        </div>
        <div className="ma-hero-art" aria-hidden="true"><ClipboardList size={58} strokeWidth={1.4} /></div>
      </header>

      <div className="ma-quick-stats">
        <div className="ma-mini-stat"><span className="ma-mini-icon"><Users size={18} /></span><div><b>{loadingInterns ? '—' : interns.length}</b><small>Active interns</small></div></div>
        <div className="ma-mini-stat"><span className="ma-mini-icon"><CalendarDays size={18} /></span><div><b>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</b><small>Assignment date</small></div></div>
        <div className="ma-mini-stat"><span className="ma-mini-icon"><Clock3 size={18} /></span><div><b>Trackable</b><small>Progress in intern dashboard</small></div></div>
      </div>

      {internError && <div className="ma-alert ma-alert-error">{internError}</div>}
      {!loadingInterns && !internError && interns.length === 0 && (
        <div className="ma-empty"><span><Users size={25} /></span><h3>No active interns assigned</h3><p>Only active interns assigned to your mentor account can receive tasks.</p><Link className="ma-secondary-btn" to="/mentor/interns">View my interns <ArrowRight size={16} /></Link></div>
      )}

      {/* ---- AI AUTO-ASSIGN SECTION (assigns to ALL active interns) ---- */}
      <form className="ma-form-card" onSubmit={aiAssign}>
        <div className="ma-form-heading">
          <div>
            <span className="ma-step"><Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />AI AUTO-ASSIGN</span>
            <h3>Generate &amp; assign a task to all interns with AI</h3>
            <p>Pick a domain and difficulty. The AI will create one task and assign it to all active interns under you.</p>
          </div>
          <span className="ma-required">Groq AI</span>
        </div>

        <div className="ma-section-label">DOMAIN &amp; DIFFICULTY</div>
        <div className="ma-form-grid">
          <div className="ma-field">
            <label htmlFor="ai-domain">Domain <span>*</span></label>
            <div className="ma-input-icon">
              <Flag size={16} />
              <select
                id="ai-domain"
                value={aiDomain}
                onChange={e => setAiDomain(e.target.value)}
                disabled={aiBusy}
              >
                {DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="ma-field">
            <label htmlFor="ai-mode">Difficulty mode <span>*</span></label>
            <div className="ma-input-icon">
              <Clock3 size={16} />
              <select
                id="ai-mode"
                value={aiMode}
                onChange={e => setAiMode(e.target.value)}
                disabled={aiBusy}
              >
                {MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {aiMessage && (
          <div className={`ma-alert ${aiMessage.type === 'success' ? 'ma-alert-success' : 'ma-alert-error'}`}>
            {aiMessage.type === 'success' ? <CheckCircle2 size={18} /> : <FileText size={18} />}
            {aiMessage.text}
          </div>
        )}

        <div className="ma-form-footer">
          <p>The AI-generated task will be assigned to <b>{interns.length}</b> active intern{interns.length === 1 ? '' : 's'} and saved to the database.</p>
          <button
            className="ma-submit"
            type="submit"
            disabled={aiBusy || loadingInterns || !interns.length}
          >
            {aiBusy ? 'Generating & assigning…' : `Generate & assign to all (${interns.length})`} <Sparkles size={16} />
          </button>
        </div>
      </form>

      {/* ---- MANUAL ASSIGNMENT SECTION (unchanged) ---- */}
      <form className="ma-form-card" onSubmit={submit}>
        <div className="ma-form-heading"><div><span className="ma-step">TASK DETAILS</span><h3>Task information</h3><p>Complete the details below to create an assignment.</p></div><span className="ma-required">* Required fields</span></div>

        <div className="ma-field ma-field-wide">
          <label htmlFor="ma-intern">Assign to intern <span>*</span></label>
          <select id="ma-intern" value={form.internId} onChange={e => update('internId', e.target.value)} required disabled={loadingInterns || !interns.length}>
            <option value="">{loadingInterns ? 'Loading assigned interns…' : 'Select an active intern'}</option>
            {interns.map(intern => <option key={intern._id} value={intern._id}>{intern.userId?.fullName || 'Intern'} · {intern.domain || intern.department || 'General'}</option>)}
          </select>
          {selectedIntern && <div className="ma-selected-intern"><span className="ma-initials">{(selectedIntern.userId?.fullName || 'I').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase()}</span><span><b>{selectedIntern.userId?.fullName || 'Intern'}</b><small>{selectedIntern.userId?.email || 'No email'} · {selectedIntern.domain || selectedIntern.department || 'General'}</small></span><CheckCircle2 size={18} /></div>}
        </div>

        <div className="ma-field ma-field-wide">
          <label htmlFor="ma-title">Task title <span>*</span></label>
          <input id="ma-title" value={form.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Build a responsive login page" maxLength={150} required />
          <small className="ma-hint">Use a short, action-oriented title (up to 150 characters).</small>
        </div>

        <div className="ma-field ma-field-wide">
          <label htmlFor="ma-description">Task description <span>*</span></label>
          <textarea id="ma-description" value={form.description} onChange={e => update('description', e.target.value)} placeholder="Explain the expected work, key requirements and what the intern should submit…" rows={5} required />
        </div>

        <div className="ma-section-label">PRIORITY &amp; SCHEDULE</div>
        <div className="ma-form-grid">
          <div className="ma-field"><label htmlFor="ma-priority">Priority <span>*</span></label><div className="ma-input-icon"><Flag size={16} /><select id="ma-priority" value={form.priority} onChange={e => update('priority', e.target.value)}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></div></div>
          <div className="ma-field"><label htmlFor="ma-frequency">Task frequency <span>*</span></label><div className="ma-input-icon"><Clock3 size={16} /><select id="ma-frequency" value={form.frequency} onChange={e => update('frequency', e.target.value)}><option value="ONCE">One-time</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option></select></div></div>
          <div className="ma-field"><label htmlFor="ma-assigned">Assigned date <span>*</span></label><div className="ma-input-icon"><CalendarDays size={16} /><input id="ma-assigned" type="date" value={form.assignedDate} onChange={e => { update('assignedDate', e.target.value); if (form.dueDate && e.target.value > form.dueDate) update('dueDate', e.target.value) }} required /></div></div>
          <div className="ma-field"><label htmlFor="ma-due">Due date <span>*</span></label><div className="ma-input-icon"><CalendarDays size={16} /><input id="ma-due" type="date" min={form.assignedDate} value={form.dueDate} onChange={e => update('dueDate', e.target.value)} required /></div></div>
        </div>

        {message && <div className={`ma-alert ${message.type === 'success' ? 'ma-alert-success' : 'ma-alert-error'}`}>{message.type === 'success' ? <CheckCircle2 size={18} /> : <FileText size={18} />}{message.text}</div>}
        <div className="ma-form-footer"><p>After assignment, the intern can view and submit this task from their existing Tasks page.</p><button className="ma-submit" type="submit" disabled={busy || loadingInterns || !interns.length}>{busy ? 'Assigning task…' : 'Assign task'} <ArrowRight size={17} /></button></div>
      </form>
    </div>
  )
}