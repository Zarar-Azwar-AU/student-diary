import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useSession } from '../auth'
import { formatWhen } from '../format'
import type { NoteCard, RosterStudent } from '../types'
import { useApi } from '../useApi'
import { Button, Card, EmptyState, ErrorState, Field, LoadingBlock, useTitle } from '../components/ui'

export function ProgressList() {
  useTitle('Progress notes')
  const session = useSession()
  const [q, setQ] = useState('')
  const [studentId, setStudentId] = useState(session.me?.user.role === 'parent' ? session.childId : '')
  const [classId, setClassId] = useState(session.me?.classes[0]?.id ?? '')
  const [form, setForm] = useState({ studentId: '', subject: 'Science', body: '' })
  const [error, setError] = useState('')
  const roster = useApi<{ students: RosterStudent[] }>(
    session.me?.user.role === 'teacher' && classId ? `/api/attendance?classId=${classId}` : null,
  )
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  const focus = session.me?.user.role === 'parent' ? session.childId : studentId
  if (focus) params.set('studentId', focus)
  const query = useApi<{ items: NoteCard[] }>(`/api/progress?${params.toString()}`)
  const students = useApi<{ items: { id: string; name: string; studentCount: number }[] }>(
    session.me?.user.role === 'teacher' ? '/api/classes' : null,
  )

  async function createNote(event: FormEvent) {
    event.preventDefault()
    if (form.body.trim().length < 10 || !form.studentId) {
      setError('Choose a student and write at least 10 characters.')
      return
    }
    setError('')
    try {
      await api('/api/progress', { method: 'POST', body: form })
      session.toast('Progress note saved. The student and linked parents were notified in the app.')
      setForm((current) => ({ ...current, body: '' }))
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not save the note.')
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Private to the student and linked parents</p>
          <h1>Progress notes</h1>
        </div>
      </header>
      <div className="search-row">
        <Field label="Search notes">
          <input value={q} onChange={(event) => setQ(event.target.value)} />
        </Field>
        {session.me?.user.role === 'teacher' ? (
          <Field label="Student">
            <select value={studentId} onChange={(event) => setStudentId(event.target.value)}>
              <option value="">All students in your classes</option>
              {roster.data?.students.map((student) => (
                <option key={student.studentId} value={student.studentId}>{student.displayName}</option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>
      {session.me?.user.role === 'parent' && session.me.children.length > 1 ? (
        <div className="chips">
          {session.me.children.map((child) => (
            <button key={child.id} type="button" className="chip" aria-pressed={child.id === session.childId} onClick={() => session.setChildId(child.id)}>
              {child.displayName}
            </button>
          ))}
        </div>
      ) : null}
      <div className="split">
        <div className="stack">
          {query.loading ? <LoadingBlock label="Loading notes" /> : null}
          {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
          {query.data && query.data.items.length === 0 ? <EmptyState title="No notes yet" body="Teachers write notes from their assigned classes." /> : null}
          {query.data?.items.map((note) => (
            <Card key={note.id}>
              <p className="kicker">{note.className} · {note.subject}</p>
              <h2>{note.studentName}</h2>
              <p>{note.body}</p>
              <p className="meta">{note.teacherName} · {formatWhen(note.createdAt, session.me?.user.preferences?.timeStyle)}</p>
              <Link to={`/progress/${note.id}`}>Open</Link>
            </Card>
          ))}
        </div>
        {session.me?.user.role === 'teacher' ? (
          <Card>
            <h2>Write a note</h2>
            <form className="stack" onSubmit={(event) => void createNote(event)}>
              <Field label="Class">
                <select value={classId} onChange={(event) => setClassId(event.target.value)}>
                  {session.me?.classes.map((room) => (
                    <option key={room.id} value={room.id}>{room.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Student">
                <select value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })}>
                  <option value="">Choose a student</option>
                  {roster.data?.students.map((student) => (
                    <option key={student.studentId} value={student.studentId}>{student.displayName}</option>
                  ))}
                </select>
              </Field>
              <p className="meta">Classes you teach: {students.data?.items.map((room) => room.name).join(', ')}</p>
              <Field label="Subject">
                <input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} />
              </Field>
              <Field label="Note">
                <textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
              </Field>
              {error ? <p className="field-error" role="alert">{error}</p> : null}
              <Button type="submit">Save note</Button>
            </form>
          </Card>
        ) : null}
      </div>
    </div>
  )
}

export function ProgressDetail() {
  useTitle('Progress note')
  const { id = '' } = useParams()
  const session = useSession()
  const query = useApi<{ note: NoteCard }>(`/api/progress/${id}`)
  const [body, setBody] = useState('')
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  if (query.loading && !query.data) return <LoadingBlock label="Loading note" />
  if (query.error || !query.data) return <ErrorState message={query.error || 'Note unavailable'} onRetry={query.reload} />
  const note = query.data.note
  const canEdit = session.me?.user.role === 'teacher' && session.me.user.id === note.teacherId
  return (
    <div className="page">
      <p className="muted"><Link to="/progress">Progress</Link> / {note.studentName}</p>
      <Card>
        <p className="kicker">{note.subject} · {note.className}</p>
        <h1>{note.studentName}</h1>
        <p>{note.body}</p>
        <p className="meta">Written by {note.teacherName} · {formatWhen(note.createdAt, session.me?.user.preferences?.timeStyle)}</p>
        <p className="meta">Visible to this student and linked parents. Admins cannot edit it.</p>
        {canEdit && !editing ? <Button onClick={() => { setBody(note.body); setEditing(true) }}>Edit note</Button> : null}
        {editing ? (
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              if (body.trim().length < 10) {
                setError('Keep the note to at least 10 characters.')
                return
              }
              api(`/api/progress/${note.id}`, { method: 'PATCH', body: { body } })
                .then(() => {
                  session.toast('Note updated.')
                  setEditing(false)
                  query.reload()
                })
                .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not update the note.'))
            }}
          >
            <Field label="Note">
              <textarea value={body} onChange={(event) => setBody(event.target.value)} />
            </Field>
            {error ? <p className="field-error">{error}</p> : null}
            <div className="actions">
              <Button type="submit">Save changes</Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </form>
        ) : null}
      </Card>
    </div>
  )
}
