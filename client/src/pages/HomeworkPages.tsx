import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useSession } from '../auth'
import { dueLabel, formatWhen } from '../format'
import type { HomeworkCard } from '../types'
import { useApi } from '../useApi'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, LoadingBlock, Modal, ProgressBar, StatusBadge, useTitle } from '../components/ui'

export function HomeworkList() {
  useTitle('Homework')
  const session = useSession()
  const [q, setQ] = useState('')
  const [subject, setSubject] = useState('')
  const [state, setState] = useState('')
  const [lifecycle, setLifecycle] = useState('')
  const student = session.me?.user.role === 'parent' ? session.childId : ''
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (subject) params.set('subject', subject)
  if (state) params.set('state', state)
  if (lifecycle) params.set('lifecycle', lifecycle)
  if (student) params.set('studentId', student)
  const query = useApi<{ items: HomeworkCard[] }>(`/api/homework?${params.toString()}`)
  const subjects = useMemo(
    () => ['English Literature', 'Social Studies', 'Mathematics', 'Science', 'Reading', 'English'],
    [],
  )

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Class diary</p>
          <h1>Homework</h1>
          <p className="lede">Search by title or instructions. Completion stays private to each student and their linked parents.</p>
        </div>
      </header>
      <div className="search-row">
        <Field label="Search">
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Title or instructions" />
        </Field>
        <Field label="Subject">
          <select value={subject} onChange={(event) => setSubject(event.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Your status">
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="">Any</option>
            <option value="pending">Pending</option>
            <option value="complete">Complete</option>
            <option value="flagged">Flagged</option>
          </select>
        </Field>
        <Field label="Lifecycle">
          <select value={lifecycle} onChange={(event) => setLifecycle(event.target.value)}>
            <option value="">Any</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
            <option value="draft">Draft</option>
          </select>
        </Field>
      </div>
      {query.loading ? <LoadingBlock label="Loading homework" /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyState title="No homework matches" body="Try another search, or ask a teacher to post an assignment." />
      ) : null}
      {query.data?.items.map((item) => {
        const due = dueLabel(item.dueAt)
        return (
          <Card key={item.id}>
            <div className="between">
              <div>
                <p className="kicker">{item.className} · {item.subject}</p>
                <h2>{item.title}</h2>
                <p className="muted">{item.instructions.length > 180 ? `${item.instructions.slice(0, 180).trimEnd()}…` : item.instructions}</p>
              </div>
              <div className="cluster">
                <Badge tone={due.tone === 'ok' ? 'info' : due.tone}>{due.text}</Badge>
                {item.myState ? <StatusBadge value={item.myState} /> : <StatusBadge value={item.lifecycle} />}
              </div>
            </div>
            {item.studentCount ? (
              <ProgressBar value={Math.round(((item.completeCount ?? 0) / item.studentCount) * 100)} label={`${item.completeCount ?? 0} of ${item.studentCount} complete`} />
            ) : null}
            <Link to={`/homework/${item.id}${student ? `?studentId=${student}` : ''}`}>Open</Link>
          </Card>
        )
      })}
    </div>
  )
}

interface Detail {
  homework: HomeworkCard
  imageDataUrl: string | null
  statuses: { studentId: string; studentName: string; state: string; flagReason: string | null; completedAt: string | null }[] | null
  comments: { id: string; authorName: string; authorRole: string; body: string; createdAt: string }[] | null
  studentId: string | null
  deliveryLabel: string
}

export function HomeworkDetail() {
  useTitle('Homework detail')
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const session = useSession()
  const studentId = params.get('studentId') || (session.me?.user.role === 'parent' ? session.childId : '')
  const query = useApi<Detail>(`/api/homework/${id}${studentId ? `?studentId=${studentId}` : ''}`)
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmComplete, setConfirmComplete] = useState(false)
  const [flagFor, setFlagFor] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const role = session.me?.user.role

  async function sendComment() {
    if (!query.data?.studentId && role === 'teacher') {
      setError('Open a student’s thread before replying.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await api(`/api/homework/${id}/comments`, {
        method: 'POST',
        body: { studentId: query.data?.studentId || session.me?.user.id, body },
      })
      setBody('')
      session.toast('Message saved in the private thread. No email was sent.')
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not send the message.')
    } finally {
      setBusy(false)
    }
  }

  async function complete() {
    setBusy(true)
    try {
      await api(`/api/homework/${id}/complete`, { method: 'POST', body: {} })
      session.toast('Marked complete. Your teacher was notified in the app.')
      setConfirmComplete(false)
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not update homework.')
      setConfirmComplete(false)
    } finally {
      setBusy(false)
    }
  }

  async function flag() {
    if (!flagFor) return
    setBusy(true)
    try {
      await api(`/api/homework/${id}/flag`, { method: 'POST', body: { studentId: flagFor, reason } })
      session.toast('Flag saved. The student and linked parents were notified in the app.')
      setFlagFor(null)
      setReason('')
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not flag this work.')
    } finally {
      setBusy(false)
    }
  }

  if (query.loading && !query.data) return <LoadingBlock label="Loading homework" />
  if (query.error || !query.data) return <ErrorState message={query.error || 'Homework unavailable'} onRetry={query.reload} />
  const item = query.data.homework
  const timeStyle = session.me?.user.preferences?.timeStyle
  return (
    <div className="page">
      <p className="muted"><Link to="/homework">Homework</Link> / {item.className}</p>
      <header className="page-head">
        <div>
          <p className="kicker">{item.subject} · {item.teacherName}</p>
          <h1>{item.title}</h1>
          <p className="lede">{dueLabel(item.dueAt).text === 'Overdue' || dueLabel(item.dueAt).text.startsWith('Due today') || dueLabel(item.dueAt).text.startsWith('Due tomorrow') ? `${dueLabel(item.dueAt).text} · ` : ''}{formatWhen(item.dueAt, timeStyle)}</p>
        </div>
        <div className="cluster">
          {item.myState ? <StatusBadge value={item.myState} /> : <StatusBadge value={item.lifecycle} />}
          {role === 'student' && item.myState !== 'complete' && item.lifecycle === 'published' ? (
            <Button onClick={() => setConfirmComplete(true)}>Mark complete</Button>
          ) : null}
        </div>
      </header>
      <div className="split">
        <div className="stack">
          <Card>
            <h2>Instructions</h2>
            <p>{item.instructions}</p>
            {query.data.imageDataUrl ? (
              <img src={query.data.imageDataUrl} alt={item.imageName ?? 'Homework attachment'} className="preview" />
            ) : (
              <p className="meta">No image attached. This demo stores images only, up to 1 MB.</p>
            )}
          </Card>
          {query.data.statuses ? (
            <Card>
              <h2>Submissions</h2>
              {query.data.statuses.length === 0 ? <EmptyState title="No students yet" body="Students appear here after the class roster is linked." /> : null}
              <div className="table-list">
                {query.data.statuses.map((row) => (
                  <div key={row.studentId} className="between">
                    <div>
                      <strong>{row.studentName}</strong>
                      <p className="meta">{row.flagReason || (row.completedAt ? `Completed ${formatWhen(row.completedAt, timeStyle)}` : 'Not complete')}</p>
                    </div>
                    <div className="actions">
                      <StatusBadge value={row.state} />
                      {role === 'teacher' ? (
                        <>
                          <Link to={`/homework/${id}?studentId=${row.studentId}`}>Thread</Link>
                          <Button variant="secondary" onClick={() => setFlagFor(row.studentId)}>Flag</Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
        <Card>
          <h2>Private homework Q&A</h2>
          <p className="meta"><span className="badge badge-info">Private</span> Visible only to the student, linked parents, and the teacher. {query.data.deliveryLabel}</p>
          {query.data.comments === null ? <p className="muted">Choose a student thread to read messages. School leaders do not see this private thread.</p> : null}
          <div className="stack">
            {query.data.comments?.map((comment) => (
              <article key={comment.id} className={`thread ${comment.authorRole === 'teacher' ? 'teacher' : ''}`}>
                <strong>{comment.authorName}</strong>
                <span className="meta">{comment.authorRole} · {formatWhen(comment.createdAt, timeStyle)}</span>
                <p>{comment.body}</p>
              </article>
            ))}
          </div>
          {role === 'student' || (role === 'teacher' && query.data.studentId) ? (
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                if (body.trim().length < 2) {
                  setError('Write at least a short question or reply.')
                  return
                }
                void sendComment()
              }}
            >
              <Field label={role === 'student' ? 'Ask a private question' : 'Reply in this thread'} hint="Parents can read this. They cannot post.">
                <textarea value={body} onChange={(event) => setBody(event.target.value)} />
              </Field>
              {error ? <p className="field-error" role="alert">{error}</p> : null}
              <Button type="submit" disabled={busy}>Send</Button>
            </form>
          ) : null}
        </Card>
      </div>
      {confirmComplete ? (
        <ConfirmDialog
          title="Mark this homework complete?"
          body="Your teacher will see the update in the class diary. No grade is stored in this demo."
          confirmLabel="Mark complete"
          busy={busy}
          onConfirm={() => void complete()}
          onClose={() => setConfirmComplete(false)}
        />
      ) : null}
      {flagFor ? (
        <Modal title="Flag this student’s work?" onClose={() => setFlagFor(null)}>
          <p>They and their linked parents will get an in-app notice. No email is sent.</p>
          <Field label="Reason" error={reason.trim().length > 0 && reason.trim().length < 3 ? 'Add a short reason.' : undefined}>
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setFlagFor(null)}>Cancel</Button>
            <Button
              disabled={busy || reason.trim().length < 3}
              onClick={() => void flag()}
            >
              Save flag
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
