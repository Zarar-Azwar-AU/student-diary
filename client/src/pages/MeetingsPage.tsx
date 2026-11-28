import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import { useSession } from '../auth'
import { downloadIcs, formatWhen, toLocalInput } from '../format'
import type { MeetingCard } from '../types'
import { useApi } from '../useApi'
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, LoadingBlock, StatusBadge, useTitle } from '../components/ui'

export function MeetingsPage() {
  useTitle('Meetings')
  const session = useSession()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const student = session.me?.user.role === 'parent' ? session.childId : ''
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (status) params.set('status', status)
  if (student) params.set('studentId', student)
  const query = useApi<{ items: MeetingCard[]; deliveryLabel: string }>(`/api/meetings?${params.toString()}`)
  const [form, setForm] = useState({
    title: 'Parent-teacher conference',
    studentId: 'user_leo',
    parentId: 'user_sarah',
    teacherId: session.me?.user.role === 'teacher' ? session.me.user.id : 'user_claire',
    startsAt: toLocalInput(),
    endsAt: toLocalInput(new Date(Date.now() + 90_000_000).toISOString()),
    location: 'Room 104',
    agenda: 'Review recent classwork and agree on one goal for home.',
  })
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ id: string; decision: 'accepted' | 'declined' } | null>(null)
  const [busy, setBusy] = useState(false)
  const canSchedule = session.me?.user.role === 'principal' || session.me?.user.role === 'teacher'

  async function schedule(event: FormEvent) {
    event.preventDefault()
    if (new Date(form.endsAt) <= new Date(form.startsAt)) {
      setError('The end time must be after the start time.')
      return
    }
    setError('')
    try {
      await api('/api/meetings', {
        method: 'POST',
        body: { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() },
      })
      session.toast('Invitation stored in the app. No email or SMS was sent.')
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not schedule the meeting.')
    }
  }

  async function respond() {
    if (!pending) return
    setBusy(true)
    try {
      await api(`/api/meetings/${pending.id}/respond`, { method: 'POST', body: { decision: pending.decision } })
      session.toast(pending.decision === 'accepted' ? 'You accepted the invitation.' : 'You declined the invitation.')
      setPending(null)
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not save your response.')
      setPending(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Parent-teacher meetings</p>
          <h1>Meetings</h1>
          <p className="lede">{query.data?.deliveryLabel}</p>
        </div>
      </header>
      <div className="search-row">
        <Field label="Search">
          <input value={q} onChange={(event) => setQ(event.target.value)} />
        </Field>
        <Field label="Response">
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Any</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="declined">Declined</option>
          </select>
        </Field>
      </div>
      {query.loading ? <LoadingBlock label="Loading meetings" /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      <div className="split">
        <div className="stack">
          {query.data && query.data.items.length === 0 ? <EmptyState title="No meetings" body="Try another filter, or schedule a conference." /> : null}
          {query.data?.items.map((meeting) => (
            <Card key={meeting.id}>
              <div className="between">
                <div>
                  <h2>{meeting.title}</h2>
                  <p className="muted">{meeting.studentName} · {meeting.teacherName} · {meeting.parentName}</p>
                  <p>{formatWhen(meeting.startsAt, session.me?.user.preferences?.timeStyle)} · {meeting.location}</p>
                  <p>{meeting.agenda}</p>
                </div>
                <StatusBadge value={meeting.response} />
              </div>
              <div className="actions">
                <Button variant="secondary" onClick={() => downloadIcs(meeting)}>Download calendar file</Button>
                {session.me?.user.role === 'parent' && meeting.response === 'pending' ? (
                  <>
                    <Button onClick={() => setPending({ id: meeting.id, decision: 'accepted' })}>Accept</Button>
                    <Button variant="danger" onClick={() => setPending({ id: meeting.id, decision: 'declined' })}>Decline</Button>
                  </>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
        {canSchedule ? (
          <Card>
            <h2>Schedule a meeting</h2>
            <p className="muted">The parent and teacher get an in-app invitation. Nothing is emailed.</p>
            <form className="stack" onSubmit={(event) => void schedule(event)}>
              <Field label="Title"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
              <Field label="Student id"><input value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} /></Field>
              <Field label="Parent id"><input value={form.parentId} onChange={(event) => setForm({ ...form, parentId: event.target.value })} /></Field>
              <Field label="Teacher id"><input value={form.teacherId} onChange={(event) => setForm({ ...form, teacherId: event.target.value })} /></Field>
              <Field label="Starts"><input type="datetime-local" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></Field>
              <Field label="Ends"><input type="datetime-local" value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} /></Field>
              <Field label="Location"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field>
              <Field label="Agenda"><textarea value={form.agenda} onChange={(event) => setForm({ ...form, agenda: event.target.value })} /></Field>
              {error ? <p className="field-error" role="alert">{error}</p> : null}
              <Button type="submit">Send invitation</Button>
            </form>
          </Card>
        ) : null}
      </div>
      {pending ? (
        <ConfirmDialog
          title={pending.decision === 'accepted' ? 'Accept this meeting?' : 'Decline this meeting?'}
          body="The teacher will see your response in the diary. No email or SMS is sent."
          confirmLabel={pending.decision === 'accepted' ? 'Accept' : 'Decline'}
          danger={pending.decision === 'declined'}
          busy={busy}
          onConfirm={() => void respond()}
          onClose={() => setPending(null)}
        />
      ) : null}
    </div>
  )
}
