import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, readImageFile } from '../api'
import { useSession } from '../auth'
import { dueLabel, formatDay, formatWhen, greeting, percent } from '../format'
import type { AnnouncementCard, AttendanceSummary, HomeworkCard, MeetingCard, NoteCard } from '../types'
import { useApi } from '../useApi'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, LoadingBlock, ProgressBar, StatusBadge, useTitle } from '../components/ui'

interface TeacherDash {
  role: 'teacher'
  today: string
  classes: { id: string; name: string; room: string; studentCount: number; unmarked: number; unmarkedStudents: { id: string; displayName: string }[] }[]
  attendance: AttendanceSummary
  homework: HomeworkCard[]
  openQuestions: { homeworkId: string; homeworkTitle: string; studentId: string; studentName: string; body: string; createdAt: string }[]
  meetings: MeetingCard[]
  recentNotes: NoteCard[]
}
interface StudentDash {
  role: 'student'
  today: string
  classRoom: { name: string; room: string; schedule: { label: string; subject: string; teacher: string; start: string; end: string; room: string; kind: string }[] } | null
  attendanceToday: { status: string; note: string | null } | null
  homework: HomeworkCard[]
  notes: NoteCard[]
  meetings: MeetingCard[]
  announcements: AnnouncementCard[]
}
interface ParentDash extends Omit<StudentDash, 'role' | 'attendanceToday'> {
  role: 'parent'
  child: { id: string; displayName: string; className: string }
  attendanceToday: { status: string; note: string | null; updatedAt?: string } | null
}
interface PrincipalDash {
  role: 'principal'
  today: string
  counts: { students: number; classes: number; teachers: number; parents: number }
  attendance: AttendanceSummary
  byClass: (AttendanceSummary & { classId: string; name: string; room: string })[]
  homeworkCompletion: { published: number; complete: number; total: number }
  meetings: MeetingCard[]
  recentNotes: NoteCard[]
  announcements: AnnouncementCard[]
}
interface AdminDash {
  role: 'admin'
  counts: { users: number; students: number; teachers: number; parents: number; classes: number; pending: number; linksToReview: number }
  pendingUsers: { id: string; displayName: string; role: string }[]
  reviewLinks: { id: string; parentName: string; studentName: string; relationship: string; status: string }[]
  recentAudit: { id: string; action: string; actorName: string; createdAt: string }[]
}
type Dash = TeacherDash | StudentDash | ParentDash | PrincipalDash | AdminDash

export function Dashboard() {
  useTitle('Dashboard')
  const session = useSession()
  const role = session.me?.user.role
  const path = role === 'parent' && session.childId ? `/api/dashboard?studentId=${session.childId}` : role ? '/api/dashboard' : null
  const query = useApi<Dash>(path)
  if (!session.me) return null
  if (query.loading && !query.data) return <LoadingBlock label="Loading dashboard" />
  if (query.error || !query.data) return <ErrorState message={query.error || 'Dashboard unavailable'} onRetry={query.reload} />
  if (query.data.role === 'teacher') return <TeacherHome data={query.data} onPosted={query.reload} />
  if (query.data.role === 'student') return <LearnerHome data={query.data} />
  if (query.data.role === 'parent') return <ParentHome data={query.data} />
  if (query.data.role === 'principal') return <PrincipalHome data={query.data} />
  return <AdminHome data={query.data} />
}

function TeacherHome({ data, onPosted }: { data: TeacherDash; onPosted: () => void }) {
  const session = useSession()
  const [subjectFilter, setSubjectFilter] = useState('All')
  const subjects = ['All', ...new Set(data.homework.map((item) => item.subject))]
  const homework = data.homework.filter((item) => subjectFilter === 'All' || item.subject === subjectFilter)
  const unmarked = data.classes.reduce((sum, room) => sum + room.unmarked, 0)
  const [form, setForm] = useState({ classId: data.classes[0]?.id ?? '', subject: 'English Literature', title: '', instructions: '', dueAt: '', imageDataUrl: '', imageName: '' })
  const [imageError, setImageError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  async function submit() {
    setBusy(true)
    setFormError('')
    try {
      await api('/api/homework', {
        method: 'POST',
        body: {
          ...form,
          dueAt: new Date(form.dueAt).toISOString(),
          imageDataUrl: form.imageDataUrl || null,
          imageName: form.imageName || undefined,
        },
      })
      setConfirm(false)
      setForm((current) => ({ ...current, title: '', instructions: '', imageDataUrl: '', imageName: '' }))
      session.toast('Homework posted. In-app notices were saved. No email was sent.')
      onPosted()
    } catch (reason) {
      setFormError(reason instanceof ApiError ? reason.message : 'Could not post homework.')
      setConfirm(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{data.classes.map((room) => room.name).join(', ') || 'Your classes'}</p>
          <h1>{greeting(session.me?.user.displayName ?? '')}</h1>
          <p className="lede">
            {formatDay(data.today)} · {data.classes.length === 1 ? '1 class today' : `${data.classes.length} classes today`} · {unmarked === 0 ? 'Attendance complete' : `${unmarked} attendance still open`}
          </p>
        </div>
        <div className="actions">
          <Link className="btn btn-secondary" to="/attendance">Mark attendance</Link>
          <a className="btn btn-primary" href="#post-homework">Add new homework</a>
        </div>
      </header>
      {unmarked > 0 ? (
        <div className="banner warn">
          <span>
            {(() => {
              const names = data.classes.flatMap((room) => room.unmarkedStudents.map((student) => student.displayName))
              return `${names.join(', ')} still ${names.length === 1 ? 'needs' : 'need'} a mark.`
            })()}
          </span>
          <Link className="btn btn-secondary" to="/attendance">Open roster</Link>
        </div>
      ) : null}
      <section className="stat-grid">
        <Card className="stat">
          <span>Today’s attendance</span>
          <strong>{data.attendance.present}/{data.attendance.total}</strong>
          <span>{data.attendance.late} late · {data.attendance.absent} absent</span>
        </Card>
        <Card className="stat">
          <span>Active homework</span>
          <strong>{data.homework.length}</strong>
          <span>Assignments still open</span>
        </Card>
        <Card className="stat">
          <span>Open questions</span>
          <strong>{data.openQuestions.length}</strong>
          <span>Waiting for a teacher reply</span>
        </Card>
        <Card className="stat">
          <span>Parent meetings</span>
          <strong>{data.meetings.length}</strong>
          <span>{data.meetings[0] ? `Next: ${formatWhen(data.meetings[0].startsAt, session.me?.user.preferences?.timeStyle)}` : 'None scheduled'}</span>
        </Card>
      </section>
      <div className="split">
        <div className="stack">
          <div className="between">
            <h2>Class diary & homework</h2>
            <div className="chips" role="group" aria-label="Filter by subject">
              {subjects.map((subject) => (
                <button key={subject} type="button" className="chip" aria-pressed={subjectFilter === subject} onClick={() => setSubjectFilter(subject)}>
                  {subject}
                </button>
              ))}
            </div>
          </div>
          {homework.length === 0 ? <EmptyState title="No homework in this filter" body="Post a new assignment or clear the subject filter." /> : null}
          {homework.map((item) => {
            const due = dueLabel(item.dueAt)
            const rate = percent(item.completeCount ?? 0, item.studentCount ?? 0)
            return (
              <Card key={item.id} className="homework-card">
                <header>
                  <div>
                    <p className="kicker">{item.subject}</p>
                    <h3>{item.title}</h3>
                  </div>
                  <Badge tone={due.tone === 'ok' ? 'info' : due.tone}>{due.text}</Badge>
                </header>
                <p className="muted">{item.instructions}</p>
                {item.studentCount ? <ProgressBar value={rate} label={`${item.completeCount ?? 0} / ${item.studentCount} complete (${rate}%)`} /> : null}
                <div className="actions">
                  <StatusBadge value={item.lifecycle} />
                  {item.openQuestionCount ? <Badge tone="warn">{item.openQuestionCount} questions</Badge> : null}
                  <Link className="btn btn-primary" to={`/homework/${item.id}`}>View submissions</Link>
                </div>
              </Card>
            )
          })}
        </div>
        <aside className="stack">
          <Card>
            <h2 id="post-homework">Post new homework</h2>
            <p className="muted">Images only, 1 MB maximum. Families are notified in the app.</p>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                if (form.title.trim().length < 3 || form.instructions.trim().length < 10 || !form.dueAt || !form.classId) {
                  setFormError('Add a class, a title, instructions of at least 10 characters, and a due time.')
                  return
                }
                setFormError('')
                setConfirm(true)
              }}
            >
              <Field label="Class">
                <select value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })}>
                  {data.classes.map((room) => (
                    <option key={room.id} value={room.id}>{room.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Subject">
                <select value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })}>
                  {['English Literature', 'Social Studies', 'Mathematics', 'Science', 'Reading'].map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
              </Field>
              <Field label="Assignment title">
                <input value={form.title} maxLength={140} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              </Field>
              <Field label="Instructions">
                <textarea value={form.instructions} maxLength={5000} onChange={(event) => setForm({ ...form, instructions: event.target.value })} />
              </Field>
              <Field label="Submission deadline">
                <input type="datetime-local" value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} />
              </Field>
              <div className="upload">
                <strong>Attachment</strong>
                <p>JPG, PNG, GIF, or WEBP · max 1 MB</p>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  aria-label="Homework image"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (!file) return
                    readImageFile(file)
                      .then((imageDataUrl) => {
                        setImageError('')
                        setForm((current) => ({ ...current, imageDataUrl, imageName: file.name }))
                      })
                      .catch((reason: unknown) => {
                        setForm((current) => ({ ...current, imageDataUrl: '', imageName: '' }))
                        setImageError(reason instanceof Error ? reason.message : 'That image was rejected.')
                      })
                  }}
                />
                {form.imageName ? <p>{form.imageName}</p> : null}
                {imageError ? <strong className="field-error">{imageError}</strong> : null}
              </div>
              {formError ? <p className="field-error" role="alert">{formError}</p> : null}
              <Button type="submit">Post to class diary</Button>
            </form>
          </Card>
          <Card>
            <h2>Student questions</h2>
            {data.openQuestions.length === 0 ? <p className="muted">No unanswered questions.</p> : null}
            {data.openQuestions.map((question) => (
              <article key={`${question.homeworkId}-${question.studentId}`} className="thread">
                <strong>{question.studentName}</strong>
                <p>{question.body}</p>
                <span className="meta">Visible to the student and linked parents · {question.homeworkTitle}</span>
                <Link to={`/homework/${question.homeworkId}?studentId=${question.studentId}`}>Reply</Link>
              </article>
            ))}
          </Card>
        </aside>
      </div>
      {confirm ? (
        <ConfirmDialog
          title="Post this homework?"
          body="Students and linked parents will get an in-app notification. No email or SMS is sent."
          confirmLabel="Post homework"
          busy={busy}
          onConfirm={() => void submit()}
          onClose={() => setConfirm(false)}
        />
      ) : null}
    </div>
  )
}

function LearnerHome({ data }: { data: StudentDash }) {
  const session = useSession()
  const open = data.homework.filter((item) => item.lifecycle === 'published' && item.myState !== 'complete')
  const done = data.homework.filter((item) => item.myState === 'complete').length
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{data.classRoom?.name} · {session.me?.school?.schoolName}</p>
          <h1>Welcome back, {session.me?.user.displayName.split(' ').slice(-1)}</h1>
          <p className="lede">{formatDay(data.today)} · {done} homework items already complete.</p>
        </div>
        <StatusBadge value={data.attendanceToday?.status ?? 'unmarked'} />
      </header>
      <div className="split">
        <div className="stack">
          <Card>
            <h2>Homework & to-do</h2>
            {open.length === 0 ? <EmptyState title="You are caught up" body="Published homework that still needs your mark will show here." /> : null}
            {data.homework.filter((item) => item.lifecycle !== 'archived').map((item) => {
              const due = dueLabel(item.dueAt)
              return (
                <article key={item.id} className="homework-card">
                  <div className="between">
                    <div>
                      <p className="kicker">{item.subject}</p>
                      <h3>{item.title}</h3>
                      <p className="muted">{item.instructions}</p>
                    </div>
                    <StatusBadge value={item.myState ?? 'pending'} />
                  </div>
                  <div className="actions">
                    <Badge tone={due.tone === 'ok' ? 'info' : due.tone}>{due.text}</Badge>
                    {item.threadCount ? <span className="meta">{item.threadCount} private messages</span> : null}
                    <Link to={`/homework/${item.id}`}>Open</Link>
                  </div>
                </article>
              )
            })}
          </Card>
          {data.notes[0] ? (
            <Card>
              <h2>Latest progress note</h2>
              <p className="kicker">{data.notes[0].subject} · {data.notes[0].teacherName}</p>
              <p>{data.notes[0].body}</p>
              <Link to={`/progress/${data.notes[0].id}`}>Read note</Link>
            </Card>
          ) : (
            <EmptyState title="No progress notes yet" body="When your teacher writes a note, it will show here for you and your linked parents." />
          )}
        </div>
        <aside className="stack">
          <Card>
            <h2>Today’s timetable</h2>
            <div className="schedule">
              {(data.classRoom?.schedule ?? []).map((period) => (
                <div key={period.label} className="schedule-row">
                  <span className="meta">{period.start}</span>
                  <span>{period.subject}</span>
                  <span className="meta">{period.room}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h2>Announcements</h2>
            {data.announcements.length === 0 ? <p className="muted">No notices right now.</p> : null}
            {data.announcements.map((item) => (
              <article key={item.id}>
                <strong>{item.title}</strong>
                <p className="muted">{item.body.slice(0, 140)}</p>
              </article>
            ))}
            <Link to="/announcements">All announcements</Link>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function ParentHome({ data }: { data: ParentDash }) {
  const session = useSession()
  const dueSoon = data.homework.filter((item) => item.lifecycle === 'published' && item.myState !== 'complete')
  const completeToday = data.homework.filter((item) => item.myState === 'complete').length
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Parent diary</p>
          <h1>{greeting(session.me?.user.displayName ?? '')}</h1>
          <p className="lede">You are viewing {data.child.displayName}. Records for other students stay hidden.</p>
        </div>
      </header>
      {session.me && session.me.children.length > 1 ? (
        <div className="chips" role="group" aria-label="Choose a child">
          {session.me.children.map((child) => (
            <button key={child.id} type="button" className="child-pill" aria-pressed={child.id === session.childId} onClick={() => session.setChildId(child.id)}>
              <span className="avatar">{child.initials}</span>
              <span>
                <strong>{child.displayName}</strong>
                <span className="meta">{child.className}</span>
              </span>
            </button>
          ))}
        </div>
      ) : null}
      <section className="stat-grid">
        <Card className="stat">
          <span>Today’s attendance</span>
          <strong>{data.attendanceToday?.status ?? 'Not marked'}</strong>
          <StatusBadge value={data.attendanceToday?.status ?? null} />
        </Card>
        <Card className="stat">
          <span>Homework still open</span>
          <strong>{dueSoon.length}</strong>
          <span>{completeToday} complete in the current list</span>
        </Card>
        <Card className="stat">
          <span>Upcoming meetings</span>
          <strong>{data.meetings.filter((item) => item.response !== 'declined').length}</strong>
          <Link to="/meetings">Respond</Link>
        </Card>
        <Card className="stat">
          <span>Latest note</span>
          <strong>{data.notes[0]?.subject ?? '—'}</strong>
          <span>{data.notes[0]?.teacherName ?? 'No note yet'}</span>
        </Card>
      </section>
      <div className="split">
        <div className="stack">
          <h2>What {data.child.displayName.split(' ')[0]} needs to do</h2>
          {dueSoon.length === 0 ? <EmptyState title="Nothing outstanding" body="Open homework for this child will appear here." /> : null}
          {data.homework.filter((item) => item.lifecycle !== 'archived').map((item) => (
            <Card key={item.id}>
              <div className="between">
                <div>
                  <p className="kicker">{item.subject} · {item.teacherName}</p>
                  <h3>{item.title}</h3>
                  <p className="muted">{item.instructions}</p>
                </div>
                <StatusBadge value={item.myState ?? 'pending'} />
              </div>
              <div className="actions">
                <span className="meta">{dueLabel(item.dueAt).text}</span>
                <Link to={`/homework/${item.id}?studentId=${data.child.id}`}>Open diary item</Link>
              </div>
            </Card>
          ))}
          {data.notes[0] ? (
            <Card>
              <h2>Teacher progress note</h2>
              <p className="kicker">{data.notes[0].teacherName} · {data.notes[0].subject}</p>
              <p>{data.notes[0].body}</p>
              <Link to={`/progress/${data.notes[0].id}`}>View note</Link>
            </Card>
          ) : null}
        </div>
        <aside className="stack">
          {data.meetings[0] ? (
            <Card>
              <h2>Upcoming meeting</h2>
              <h3>{data.meetings[0].title}</h3>
              <p>{formatWhen(data.meetings[0].startsAt, session.me?.user.preferences?.timeStyle)}</p>
              <p className="muted">{data.meetings[0].location}</p>
              <StatusBadge value={data.meetings[0].response} />
              <Link className="btn btn-primary" to="/meetings">Review invitation</Link>
            </Card>
          ) : (
            <EmptyState title="No meeting invitation" body="When the school schedules a conference, you can accept or decline here." />
          )}
          <Card>
            <h2>School bulletins</h2>
            {data.announcements.map((item) => (
              <article key={item.id}>
                <strong>{item.title}</strong>
                <p className="muted">{item.className}</p>
                {item.requiresAck && !item.acknowledged ? <Badge tone="warn">Acknowledgment needed</Badge> : null}
              </article>
            ))}
            <Link to="/announcements">Open announcements</Link>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function PrincipalHome({ data }: { data: PrincipalDash }) {
  const session = useSession()
  const rate = percent(data.attendance.present + data.attendance.late, data.attendance.total)
  const homeworkRate = percent(data.homeworkCompletion.complete, data.homeworkCompletion.total)
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Executive overview · {session.me?.school?.academicYear}</p>
          <h1>{session.me?.school?.schoolName ?? 'School'} overview</h1>
          <p className="lede">{formatDay(data.today)} · Counts come from the demo roster, not a live district feed.</p>
        </div>
        <div className="actions">
          <Link className="btn btn-secondary" to="/announcements">Review notices</Link>
          <Link className="btn btn-primary" to="/meetings">Schedule a meeting</Link>
        </div>
      </header>
      <section className="stat-grid">
        <Card className="stat"><span>Students</span><strong>{data.counts.students}</strong><span>{data.counts.classes} classes · {data.counts.teachers} teachers</span></Card>
        <Card className="stat"><span>Today’s attendance</span><strong>{rate}%</strong><span>{data.attendance.present} present · {data.attendance.absent} absent · {data.attendance.late} late</span></Card>
        <Card className="stat"><span>Homework completion</span><strong>{homeworkRate}%</strong><span>{data.homeworkCompletion.complete} / {data.homeworkCompletion.total} published items</span></Card>
        <Card className="stat"><span>Meetings</span><strong>{data.meetings.length}</strong><span>{data.meetings.filter((item) => item.response === 'pending').length} waiting on a parent</span></Card>
      </section>
      <div className="split">
        <Card>
          <h2>Attendance by class</h2>
          <div className="table-list">
            {data.byClass.map((room) => (
              <div key={room.classId} className="between">
                <div>
                  <strong>{room.name}</strong>
                  <p className="meta">Room {room.room} · {room.unmarked} unmarked</p>
                </div>
                <span>{room.present} present · {room.absent} absent · {room.late} late</span>
              </div>
            ))}
          </div>
          <Link to="/attendance">Open a class roster</Link>
        </Card>
        <div className="stack">
          <Card>
            <h2>Recent progress notes</h2>
            {data.recentNotes.map((note) => (
              <article key={note.id}>
                <strong>{note.studentName}</strong>
                <p className="muted">{note.subject} · {note.teacherName}</p>
                <p>{note.body.slice(0, 160)}</p>
              </article>
            ))}
          </Card>
          <Card>
            <h2>Announcements</h2>
            {data.announcements.map((item) => (
              <p key={item.id}><strong>{item.title}</strong></p>
            ))}
          </Card>
        </div>
      </div>
    </div>
  )
}

function AdminHome({ data }: { data: AdminDash }) {
  const session = useSession()
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">IT console · demo directory</p>
          <h1>Admin overview</h1>
          <p className="lede">Manage fictional accounts and links. Attendance and progress notes stay with teachers.</p>
        </div>
        <Link className="btn btn-primary" to="/admin">Manage users</Link>
      </header>
      <section className="stat-grid">
        <Card className="stat"><span>People</span><strong>{data.counts.users}</strong><span>{data.counts.students} students · {data.counts.teachers} teachers · {data.counts.parents} parents</span></Card>
        <Card className="stat"><span>Classes</span><strong>{data.counts.classes}</strong><span>Homeroom sections in the demo</span></Card>
        <Card className="stat"><span>Pending accounts</span><strong>{data.counts.pending}</strong><span>Waiting for activation</span></Card>
        <Card className="stat"><span>Links to review</span><strong>{data.counts.linksToReview}</strong><span>Guardian links not yet active</span></Card>
      </section>
      <div className="split">
        <Card>
          <h2>Pending demo accounts</h2>
          {data.pendingUsers.length === 0 ? <p className="muted">No accounts are waiting.</p> : null}
          {data.pendingUsers.map((user) => (
            <p key={user.id}><strong>{user.displayName}</strong> · {user.role}</p>
          ))}
          <h2>Links needing review</h2>
          {data.reviewLinks.map((link) => (
            <p key={link.id}>{link.parentName} → {link.studentName} ({link.relationship})</p>
          ))}
        </Card>
        <Card>
          <h2>Recent admin changes</h2>
          {data.recentAudit.map((event) => (
            <p key={event.id}>
              <strong>{event.action}</strong>
              <span className="muted"> · {event.actorName} · {formatWhen(event.createdAt, session.me?.user.preferences?.timeStyle)}</span>
            </p>
          ))}
        </Card>
      </div>
    </div>
  )
}
