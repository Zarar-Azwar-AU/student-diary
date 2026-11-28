import { useState } from 'react'
import { api, ApiError } from '../api'
import { useSession } from '../auth'
import { formatWhen } from '../format'
import { useApi } from '../useApi'
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, LoadingBlock, StatusBadge, useTitle } from '../components/ui'
import type { Role, UserStatus } from '../../../shared/types'

interface AdminUser {
  id: string
  displayName: string
  email: string
  role: Role
  status: UserStatus
  className: string
  links: { id: string; status: string; relationship: string; otherName: string }[]
}
interface AuditRow {
  id: string
  action: string
  actorName: string
  entityType: string
  createdAt: string
  detailJson: string
}

export function AdminPage() {
  useTitle('Admin')
  const session = useSession()
  const [tab, setTab] = useState<'people' | 'links' | 'school' | 'audit'>('people')
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (role) params.set('role', role)
  if (status) params.set('status', status)
  const users = useApi<{ items: AdminUser[] }>(session.me?.user.role === 'admin' ? `/api/admin/users?${params.toString()}` : null)
  const classes = useApi<{ items: { id: string; name: string; room: string; leadTeacherName: string; studentCount: number; teachers: { id: string; teacherName: string; isLead: boolean }[] }[] }>(
    '/api/classes',
  )
  const audit = useApi<{ items: AuditRow[] }>(tab === 'audit' ? '/api/admin/audit' : null)
  const [userForm, setUserForm] = useState({ displayName: '', email: '', role: 'student', classId: '', status: 'active' })
  const [linkForm, setLinkForm] = useState({ parentId: 'user_mark', studentId: 'user_leo', relationship: 'Father', status: 'needs_review' })
  const [assignForm, setAssignForm] = useState({ teacherId: 'user_jordan', classId: 'class_5b', isLead: false })
  const [settings, setSettings] = useState({ schoolName: session.me?.school?.schoolName ?? '', academicYear: session.me?.school?.academicYear ?? '', termLabel: session.me?.school?.termLabel ?? '' })
  const [error, setError] = useState('')
  const [deactivate, setDeactivate] = useState<AdminUser | null>(null)

  if (session.me && session.me.user.role !== 'admin') {
    return <EmptyState title="Admin only" body="This console is limited to the admin demo profile." />
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setError('')
    try {
      await action()
      session.toast(success)
      users.reload()
      classes.reload()
      audit.reload()
      await session.refresh()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'That change was rejected.')
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Directory & settings</p>
          <h1>Admin management</h1>
          <p className="lede">Changes are written to the audit log. Academic records are not edited here.</p>
        </div>
      </header>
      <div className="chips" role="tablist" aria-label="Admin sections">
        {(['people', 'links', 'school', 'audit'] as const).map((item) => (
          <button key={item} type="button" className="chip" role="tab" aria-selected={tab === item} onClick={() => setTab(item)}>
            {item}
          </button>
        ))}
      </div>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      {tab === 'people' ? (
        <div className="split">
          <div className="stack">
            <div className="search-row">
              <Field label="Search people"><input value={q} onChange={(event) => setQ(event.target.value)} /></Field>
              <Field label="Role">
                <select value={role} onChange={(event) => setRole(event.target.value)}>
                  <option value="">All</option>
                  {['student', 'parent', 'teacher', 'principal', 'admin'].map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
              <Field label="Status">
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="">Any</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="deactivated">Deactivated</option>
                </select>
              </Field>
            </div>
            {users.loading ? <LoadingBlock label="Loading people" /> : null}
            {users.error ? <ErrorState message={users.error} onRetry={users.reload} /> : null}
            {users.data?.items.map((person) => (
              <Card key={person.id} className="person-row">
                <div>
                  <strong>{person.displayName}</strong>
                  <p className="meta">{person.email}</p>
                  <p className="muted">{person.links.map((link) => `${link.relationship}: ${link.otherName} (${link.status})`).join(' · ')}</p>
                </div>
                <span>{person.role}{person.className ? ` · ${person.className}` : ''}</span>
                <StatusBadge value={person.status} />
                <div className="actions">
                  {person.status !== 'active' ? (
                    <Button variant="secondary" onClick={() => void run(() => api(`/api/admin/users/${person.id}`, { method: 'PATCH', body: { status: 'active' } }), 'Account activated.')}>
                      Activate
                    </Button>
                  ) : (
                    <Button variant="danger" onClick={() => setDeactivate(person)}>Deactivate</Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
          <Card>
            <h2>Add demo user</h2>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                void run(
                  () =>
                    api('/api/admin/users', {
                      method: 'POST',
                      body: {
                        displayName: userForm.displayName,
                        email: userForm.email,
                        role: userForm.role,
                        status: userForm.status,
                        classId: userForm.role === 'student' ? userForm.classId : null,
                      },
                    }),
                  'Demo account created.',
                )
              }}
            >
              <Field label="Name"><input required minLength={2} value={userForm.displayName} onChange={(event) => setUserForm({ ...userForm, displayName: event.target.value })} /></Field>
              <Field label="Email"><input required type="email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} /></Field>
              <Field label="Role">
                <select value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value })}>
                  {['student', 'parent', 'teacher', 'principal', 'admin'].map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
              {userForm.role === 'student' ? (
                <Field label="Class">
                  <select value={userForm.classId} onChange={(event) => setUserForm({ ...userForm, classId: event.target.value })}>
                    <option value="">Choose</option>
                    {classes.data?.items.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
                  </select>
                </Field>
              ) : null}
              <Field label="Status">
                <select value={userForm.status} onChange={(event) => setUserForm({ ...userForm, status: event.target.value })}>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                </select>
              </Field>
              <Button type="submit">Create account</Button>
            </form>
          </Card>
        </div>
      ) : null}
      {tab === 'links' ? (
        <div className="split">
          <Card>
            <h2>Assign a teacher</h2>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                void run(() => api('/api/admin/assignments', { method: 'POST', body: assignForm }), 'Teacher assigned.')
              }}
            >
              <Field label="Teacher id"><input value={assignForm.teacherId} onChange={(event) => setAssignForm({ ...assignForm, teacherId: event.target.value })} /></Field>
              <Field label="Class">
                <select value={assignForm.classId} onChange={(event) => setAssignForm({ ...assignForm, classId: event.target.value })}>
                  {classes.data?.items.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
                </select>
              </Field>
              <label className="clause"><input type="checkbox" checked={assignForm.isLead} onChange={(event) => setAssignForm({ ...assignForm, isLead: event.target.checked })} /> Make homeroom lead</label>
              <Button type="submit">Assign</Button>
            </form>
            <div className="stack">
              {classes.data?.items.map((room) => (
                <div key={room.id}>
                  <strong>{room.name}</strong>
                  <p className="meta">Room {room.room} · {room.studentCount} students · Lead {room.leadTeacherName}</p>
                  {room.teachers.map((teacher) => (
                    <div key={teacher.id} className="between">
                      <span>{teacher.teacherName}{teacher.isLead ? ' · lead' : ''}</span>
                      <Button variant="ghost" onClick={() => void run(() => api(`/api/admin/assignments/${teacher.id}`, { method: 'DELETE' }), 'Assignment removed.')}>
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h2>Link a parent and student</h2>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                void run(() => api('/api/admin/guardian-links', { method: 'POST', body: linkForm }), 'Link saved for review.')
              }}
            >
              <Field label="Parent id"><input value={linkForm.parentId} onChange={(event) => setLinkForm({ ...linkForm, parentId: event.target.value })} /></Field>
              <Field label="Student id"><input value={linkForm.studentId} onChange={(event) => setLinkForm({ ...linkForm, studentId: event.target.value })} /></Field>
              <Field label="Relationship"><input value={linkForm.relationship} onChange={(event) => setLinkForm({ ...linkForm, relationship: event.target.value })} /></Field>
              <Button type="submit">Create link</Button>
            </form>
            <h3>Needs review</h3>
            {users.data?.items.flatMap((person) => person.links.filter((link) => link.status === 'needs_review').map((link) => ({ ...link, person }))).length === 0 ? (
              <p className="muted">No links are waiting.</p>
            ) : null}
            {users.data?.items.flatMap((person) =>
              person.links
                .filter((link) => link.status === 'needs_review')
                .map((link) => (
                  <div key={link.id} className="between">
                    <span>{person.displayName} · {link.relationship} · {link.otherName}</span>
                    <Button variant="secondary" onClick={() => void run(() => api(`/api/admin/guardian-links/${link.id}`, { method: 'PATCH', body: { status: 'active' } }), 'Link activated.')}>
                      Mark active
                    </Button>
                  </div>
                )),
            )}
          </Card>
        </div>
      ) : null}
      {tab === 'school' ? (
        <Card>
          <h2>School settings</h2>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              void run(() => api('/api/admin/settings', { method: 'PATCH', body: settings }), 'School settings saved.')
            }}
          >
            <Field label="School name"><input value={settings.schoolName} onChange={(event) => setSettings({ ...settings, schoolName: event.target.value })} /></Field>
            <Field label="Academic year"><input value={settings.academicYear} onChange={(event) => setSettings({ ...settings, academicYear: event.target.value })} /></Field>
            <Field label="Term label"><input value={settings.termLabel} onChange={(event) => setSettings({ ...settings, termLabel: event.target.value })} /></Field>
            <Button type="submit">Save settings</Button>
          </form>
          <div className="stack">
            {classes.data?.items.map((room) => (
              <ClassEditor key={room.id} id={room.id} name={room.name} room={room.room} onSaved={() => void run(async () => undefined, 'Class updated.')} />
            ))}
          </div>
        </Card>
      ) : null}
      {tab === 'audit' ? (
        <div className="stack">
          {audit.loading ? <LoadingBlock label="Loading audit log" /> : null}
          {audit.error ? <ErrorState message={audit.error} onRetry={audit.reload} /> : null}
          {audit.data?.items.map((event) => (
            <Card key={event.id}>
              <strong>{event.action}</strong>
              <p className="muted">{event.actorName} · {event.entityType} · {formatWhen(event.createdAt, session.me?.user.preferences?.timeStyle)}</p>
              <p className="meta">{event.detailJson}</p>
            </Card>
          ))}
        </div>
      ) : null}
      {deactivate ? (
        <ConfirmDialog
          title={`Deactivate ${deactivate.displayName}?`}
          body="They will no longer be able to open the diary until an admin activates the account again."
          confirmLabel="Deactivate"
          danger
          onConfirm={() => {
            void run(() => api(`/api/admin/users/${deactivate.id}`, { method: 'PATCH', body: { status: 'deactivated' } }), 'Account deactivated.')
            setDeactivate(null)
          }}
          onClose={() => setDeactivate(null)}
        />
      ) : null}
    </div>
  )
}

function ClassEditor({ id, name, room, onSaved }: { id: string; name: string; room: string; onSaved: () => void }) {
  const [nextName, setNextName] = useState(name)
  const [nextRoom, setNextRoom] = useState(room)
  return (
    <form
      className="search-row"
      onSubmit={(event) => {
        event.preventDefault()
        void api(`/api/admin/classes/${id}`, { method: 'PATCH', body: { name: nextName, room: nextRoom } }).then(onSaved)
      }}
    >
      <Field label="Class name"><input value={nextName} onChange={(event) => setNextName(event.target.value)} /></Field>
      <Field label="Room"><input value={nextRoom} onChange={(event) => setNextRoom(event.target.value)} /></Field>
      <Button type="submit">Update class</Button>
    </form>
  )
}
