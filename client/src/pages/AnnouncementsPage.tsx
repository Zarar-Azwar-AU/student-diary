import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import { useSession } from '../auth'
import { formatWhen } from '../format'
import type { AnnouncementCard } from '../types'
import { useApi } from '../useApi'
import { Badge, Button, Card, EmptyState, ErrorState, Field, LoadingBlock, Modal, useTitle } from '../components/ui'

export function AnnouncementsPage() {
  useTitle('Announcements')
  const session = useSession()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('')
  const student = session.me?.user.role === 'parent' ? session.childId : ''
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (scope) params.set('scope', scope)
  if (student) params.set('studentId', student)
  const query = useApi<{ items: AnnouncementCard[]; deliveryLabel: string }>(`/api/announcements?${params.toString()}`)
  const [form, setForm] = useState({ title: '', body: '', scope: session.me?.user.role === 'principal' ? 'school' : 'class', classId: session.me?.classes[0]?.id ?? '', requiresAck: false })
  const [error, setError] = useState('')
  const [ackFor, setAckFor] = useState<AnnouncementCard | null>(null)
  const [signedName, setSignedName] = useState(session.me?.user.displayName ?? '')
  const [clauses, setClauses] = useState<[boolean, boolean, boolean]>([false, false, false])
  const canPost = session.me?.user.role === 'principal' || session.me?.user.role === 'teacher'

  async function publish(event: FormEvent) {
    event.preventDefault()
    if (form.title.trim().length < 3 || form.body.trim().length < 10) {
      setError('Add a title and a notice of at least 10 characters.')
      return
    }
    setError('')
    try {
      await api('/api/announcements', {
        method: 'POST',
        body: {
          title: form.title,
          body: form.body,
          scope: form.scope,
          classId: form.scope === 'class' ? form.classId : null,
          requiresAck: form.requiresAck,
        },
      })
      session.toast('Announcement published in the diary. No email or SMS was sent.')
      setForm((current) => ({ ...current, title: '', body: '' }))
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not publish.')
    }
  }

  async function acknowledge() {
    if (!ackFor || !session.childId) return
    if (clauses.some((clause) => !clause) || signedName.trim().length < 3) return
    try {
      const result = await api<{ message: string }>(`/api/announcements/${ackFor.id}/acknowledge`, {
        method: 'POST',
        body: { studentId: session.childId, signedName, acceptedClauses: [true, true, true] },
      })
      session.toast(result.message)
      setAckFor(null)
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not store the acknowledgment.')
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Institutional notices</p>
          <h1>Announcements</h1>
          <p className="lede">{query.data?.deliveryLabel}</p>
        </div>
      </header>
      <div className="search-row">
        <Field label="Search notices">
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Title or text" />
        </Field>
        <Field label="Scope">
          <select value={scope} onChange={(event) => setScope(event.target.value)}>
            <option value="">All</option>
            <option value="school">School</option>
            <option value="class">Class</option>
          </select>
        </Field>
      </div>
      {query.loading ? <LoadingBlock label="Loading announcements" /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      <div className="split">
        <div className="stack">
          {query.data && query.data.items.length === 0 ? <EmptyState title="No notices" body="School and class announcements you can see will appear here." /> : null}
          {query.data?.items.map((item) => (
            <Card key={item.id}>
              <div className="between">
                <div>
                  <p className="kicker">{item.className} · {item.authorName}</p>
                  <h2>{item.title}</h2>
                  <p>{item.body}</p>
                  <p className="meta">{formatWhen(item.createdAt, session.me?.user.preferences?.timeStyle)}</p>
                </div>
                <div className="cluster">
                  {item.requiresAck ? <Badge tone={item.acknowledged ? 'ok' : 'warn'}>{item.acknowledged ? 'Acknowledged' : 'Action needed'}</Badge> : <Badge tone="neutral">Informational</Badge>}
                </div>
              </div>
              {session.me?.user.role === 'parent' && item.requiresAck && !item.acknowledged ? (
                <Button onClick={() => setAckFor(item)}>Review & acknowledge</Button>
              ) : null}
              {item.acknowledgment ? <p className="meta">Recorded as {item.acknowledgment.signedName}. This is a diary acknowledgment, not a legal e-sign service.</p> : null}
            </Card>
          ))}
        </div>
        {canPost ? (
          <Card>
            <h2>Publish</h2>
            <form className="stack" onSubmit={(event) => void publish(event)}>
              <Field label="Title"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
              <Field label="Notice"><textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} /></Field>
              <Field label="Audience">
                <select
                  value={form.scope}
                  onChange={(event) => setForm({ ...form, scope: event.target.value })}
                  disabled={session.me?.user.role !== 'principal'}
                >
                  {session.me?.user.role === 'principal' ? <option value="school">Whole school</option> : null}
                  <option value="class">One class</option>
                </select>
              </Field>
              {form.scope === 'class' ? (
                <Field label="Class">
                  <select value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })}>
                    {session.me?.classes.map((room) => (
                      <option key={room.id} value={room.id}>{room.name}</option>
                    ))}
                  </select>
                </Field>
              ) : null}
              {session.me?.user.role === 'principal' ? (
                <label className="clause">
                  <input type="checkbox" checked={form.requiresAck} onChange={(event) => setForm({ ...form, requiresAck: event.target.checked })} />
                  Ask guardians to acknowledge this notice
                </label>
              ) : null}
              {error ? <p className="field-error" role="alert">{error}</p> : null}
              <Button type="submit">Publish notice</Button>
            </form>
          </Card>
        ) : null}
      </div>
      {ackFor ? (
        <Modal title="Guardian acknowledgment" onClose={() => setAckFor(null)}>
          <p>For {session.child?.displayName}. Typing your name stores a diary receipt. It is not a legally binding electronic signature, and no email is sent.</p>
          <label className="clause"><input type="checkbox" checked={clauses[0]} onChange={(event) => setClauses([event.target.checked, clauses[1], clauses[2]])} /> I have read “{ackFor.title}”.</label>
          <label className="clause"><input type="checkbox" checked={clauses[1]} onChange={(event) => setClauses([clauses[0], event.target.checked, clauses[2]])} /> I understand the instructions that apply to my child.</label>
          <label className="clause"><input type="checkbox" checked={clauses[2]} onChange={(event) => setClauses([clauses[0], clauses[1], event.target.checked])} /> I am the linked guardian recording this acknowledgment.</label>
          <Field label="Type your full name">
            <input value={signedName} onChange={(event) => setSignedName(event.target.value)} />
          </Field>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setAckFor(null)}>Cancel</Button>
            <Button disabled={clauses.some((clause) => !clause) || signedName.trim().length < 3} onClick={() => void acknowledge()}>
              Confirm acknowledgment
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
