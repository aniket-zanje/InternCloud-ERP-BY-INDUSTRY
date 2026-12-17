import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, assetUrl } from '../../api/client'
import './MentorReviews.css'

const statusLabel = (status = 'PENDING') => ({
  PENDING: 'Awaiting review',
  APPROVED: 'Approved',
  REVISION_REQUIRED: 'Revision requested',
  REJECTED: 'Rejected',
}[status] || status.replaceAll('_', ' '))

const formatDate = (value) => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const internName = (submission) =>
  submission?.internId?.userId?.fullName ||
  submission?.internId?.fullName ||
  submission?.internId?.userId?.email ||
  'Intern'

const initials = (name) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'IN'

export default function MentorReviews() {
  const [tasks, setTasks] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('PENDING')
  const [drafts, setDrafts] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const taskResponse = await api.get('/tasks/mentor')
      const taskList = Array.isArray(taskResponse.tasks) ? taskResponse.tasks : []
      setTasks(taskList)

      const responses = await Promise.all(
        taskList.map((task) =>
          api.get(`/submissions/tasks/${task._id}`)
            .catch((requestError) => {
              // A task with no submissions should not prevent other submissions from loading.
              if (requestError.status === 404) return { submissions: [] }
              throw requestError
            })
        )
      )
      const all = responses.flatMap((response) => response.submissions || [])
      setSubmissions(all.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load submissions. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const counts = useMemo(() => ({
    total: submissions.length,
    pending: submissions.filter((item) => item.reviewStatus === 'PENDING').length,
    approved: submissions.filter((item) => item.reviewStatus === 'APPROVED').length,
    revision: submissions.filter((item) => item.reviewStatus === 'REVISION_REQUIRED').length,
    rejected: submissions.filter((item) => item.reviewStatus === 'REJECTED').length,
  }), [submissions])

  const visibleSubmissions = useMemo(() => {
    const query = search.trim().toLowerCase()
    return submissions.filter((submission) => {
      const matchesFilter = filter === 'ALL' || submission.reviewStatus === filter
      const matchesSearch = !query ||
        internName(submission).toLowerCase().includes(query) ||
        (submission.taskId?.title || '').toLowerCase().includes(query) ||
        (submission.submissionText || '').toLowerCase().includes(query)
      return matchesFilter && matchesSearch
    })
  }, [submissions, filter, search])

  const updateDraft = (id, field, value) => {
    setDrafts((current) => ({
      ...current,
      [id]: { score: '80', feedback: '', ...current[id], [field]: value },
    }))
  }

  async function review(submission, reviewStatus) {
    const draft = drafts[submission._id] || { score: '80', feedback: '' }
    const score = Number(draft.score)
    const mentorComment = (draft.feedback || '').trim()

    if (reviewStatus === 'APPROVED' && (!Number.isInteger(score) || score < 0 || score > 100)) {
      setError('Enter a whole-number score between 0 and 100 before approving.')
      return
    }
    if (reviewStatus === 'REVISION_REQUIRED' && !mentorComment) {
      setError('Please add feedback before requesting a revision.')
      return
    }

    setError('')
    setNotice('')
    setBusyId(submission._id)
    try {
      await api.patch(`/submissions/${submission._id}/review`, {
        body: {
          reviewStatus,
          ...(reviewStatus === 'APPROVED' ? { score } : {}),
          mentorComment,
        },
      })
      setNotice(`Submission ${statusLabel(reviewStatus).toLowerCase()} successfully.`)
      await load()
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this review.')
    } finally {
      setBusyId('')
    }
  }

  if (loading) {
    return (
      <main className="mr-page">
        <div className="mr-loading"><span className="mr-spinner" />Loading submissions…</div>
      </main>
    )
  }

  return (
    <main className="mr-page">
      <header className="mr-header">
        <div>
          <span className="mr-eyebrow">MENTOR WORKSPACE</span>
          <h1>Submission Reviews</h1>
          <p>Evaluate intern work, provide clear feedback and track review decisions.</p>
        </div>
        <button type="button" className="mr-refresh" onClick={load} disabled={loading || !!busyId}>
          <span aria-hidden="true">↻</span> Refresh
        </button>
      </header>

      <section className="mr-stats" aria-label="Submission summary">
        <article className="mr-stat mr-stat-total"><span className="mr-stat-icon">▤</span><div><small>Total submissions</small><strong>{counts.total}</strong><em>Across your assigned tasks</em></div></article>
        <article className="mr-stat mr-stat-pending"><span className="mr-stat-icon">◷</span><div><small>Awaiting review</small><strong>{counts.pending}</strong><em>Needs your attention</em></div></article>
        <article className="mr-stat mr-stat-approved"><span className="mr-stat-icon">✓</span><div><small>Approved</small><strong>{counts.approved}</strong><em>Successfully completed</em></div></article>
        <article className="mr-stat mr-stat-revision"><span className="mr-stat-icon">↻</span><div><small>Revision requested</small><strong>{counts.revision}</strong><em>Sent back to interns</em></div></article>
      </section>

      {error && <div className="mr-alert mr-alert-error" role="alert">{error}</div>}
      {notice && <div className="mr-alert mr-alert-success" role="status">{notice}</div>}

      <section className="mr-workspace">
        <div className="mr-toolbar">
          <div><h2>Submitted work</h2><p>Review each submission and record your decision.</p></div>
          <label className="mr-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search intern or task…" /></label>
        </div>

        <div className="mr-filters" role="tablist" aria-label="Filter submissions">
          {[
            ['PENDING', `Awaiting review (${counts.pending})`],
            ['ALL', `All submissions (${counts.total})`],
            ['APPROVED', `Approved (${counts.approved})`],
            ['REVISION_REQUIRED', `Revision (${counts.revision})`],
            ['REJECTED', `Rejected (${counts.rejected})`],
          ].map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={filter === value}
              className={filter === value ? 'mr-filter mr-filter-active' : 'mr-filter'}
              onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>

        {!visibleSubmissions.length ? (
          <div className="mr-empty">
            <div className="mr-empty-icon">▤</div>
            <h3>{submissions.length ? 'No matching submissions' : 'No submissions yet'}</h3>
            <p>{submissions.length ? 'Try another filter or search term.' : 'When your interns submit assigned tasks, their work will appear here for review.'}</p>
          </div>
        ) : (
          <div className="mr-submission-grid">
            {visibleSubmissions.map((submission) => {
              const name = internName(submission)
              const status = submission.reviewStatus || 'PENDING'
              const draft = drafts[submission._id] || { score: '80', feedback: '' }
              const isPending = status === 'PENDING'
              const photo = submission.internId?.userId?.profileImage || submission.internId?.profileImage
              return (
                <article className="mr-submission-card" key={submission._id}>
                  <div className="mr-card-topline">
                    <span className={`mr-status mr-status-${status.toLowerCase()}`}>{statusLabel(status)}</span>
                    <span className="mr-attempt">Attempt {submission.attemptNumber || 1}</span>
                  </div>

                  <div className="mr-task-heading">
                    <div className="mr-task-symbol">▣</div>
                    <div><h3>{submission.taskId?.title || 'Task submission'}</h3><span>Submitted {formatDate(submission.submittedAt)}</span></div>
                  </div>

                  <div className="mr-intern">
                    {photo ? <img src={assetUrl(photo)} alt="" /> : <span className="mr-avatar-fallback">{initials(name)}</span>}
                    <div><strong>{name}</strong><small>{submission.internId?.userId?.email || 'Intern'}</small></div>
                  </div>

                  <div className="mr-description">
                    <span className="mr-section-label">SUBMISSION NOTES</span>
                    <p>{submission.submissionText || 'No written description provided.'}</p>
                  </div>

                  {!!submission.submissionLinks?.length && (
                    <div className="mr-files">
                      <span className="mr-section-label">ATTACHMENTS & LINKS</span>
                      <div className="mr-file-list">
                        {submission.submissionLinks.map((link, index) => (
                          <a key={`${submission._id}-${index}`} href={assetUrl(link)} target="_blank" rel="noreferrer">
                            <span>↗</span> Open submission {index + 1}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {!isPending && (
                    <div className="mr-decision">
                      {typeof submission.score === 'number' && <span>Score <strong>{submission.score}/100</strong></span>}
                      {submission.mentorComment && <p>{submission.mentorComment}</p>}
                    </div>
                  )}

                  {isPending && (
                    <div className="mr-review-form">
                      <div className="mr-form-heading"><strong>Evaluation</strong><span>Provide a score and feedback</span></div>
                      <label className="mr-field">Score <span>(0–100)</span>
                        <input type="number" min="0" max="100" step="1" value={draft.score}
                          onChange={(event) => updateDraft(submission._id, 'score', event.target.value)} />
                      </label>
                      <label className="mr-field">Mentor feedback
                        <textarea rows="3" value={draft.feedback}
                          onChange={(event) => updateDraft(submission._id, 'feedback', event.target.value)}
                          placeholder="Share what was done well and what can be improved…" />
                      </label>
                      <div className="mr-actions">
                        <button type="button" className="mr-action mr-approve" disabled={!!busyId} onClick={() => review(submission, 'APPROVED')}>
                          {busyId === submission._id ? 'Saving…' : '✓ Approve'}
                        </button>
                        <button type="button" className="mr-action mr-revision" disabled={!!busyId} onClick={() => review(submission, 'REVISION_REQUIRED')}>↻ Request revision</button>
                        <button type="button" className="mr-action mr-reject" disabled={!!busyId} onClick={() => review(submission, 'REJECTED')}>Reject</button>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
