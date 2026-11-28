import { useEffect, useState } from 'react'
import { api, ApiError } from '../api'
import { useSession } from '../auth'
import { formatDay, formatShortDay, todayUtcDate } from '../format'
import type { AttendanceSummary, RosterStudent } from '../types'
import { useApi } from '../useApi'
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, LoadingBlock, StatusBadge, useTitle } from '../components/ui'
import type { AttendanceStatus } from '../../../shared/types'

const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused']

interface RosterResponse {
  mode: 'roster'
  date: string
  classId: string
  className: string
  room: string
  summary: AttendanceSummary
  students: RosterStudent[]
  deliveryLabel: string
}
interface HistoryResponse {
  mode: 'history'
  student: { displayName: string }
  items: { id: string; date: string; status: AttendanceStatus; note: string | null; className: string }[]
  today: { status: AttendanceStatus; note: string | null } | null
  deliveryLabel: string
}

export function AttendancePage() {
  useTitle('Attendance')
  const session = useSession()
  const role = session.me?.user.role
  if (role === 'teacher' || role === 'principal') return <Roster />
  return <History />
}

function Roster() {
  const session = useSession()
  const classes = session.me?.classes ?? []
  const [classId, setClassId] = useState(classes[0]?.id ?? '')
  const [date, setDate] = useState(todayUtcDate())
  const [filter, setFilter] = useState('all')
  const query = useApi<RosterResponse>(classId ? `/api/attendance?classId=${classId}&date=${date}` : null)
  const [marks, setMarks] = useState<Record<string, { status: AttendanceStatus | null; note: string }>>({})
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!query.data || query.data.mode !== 'roster') return
    const next: Record<string, { status: AttendanceStatus | null; note: string }> = {}
    for (const student of query.data.students) next[student.studentId] = { status: student.status, note: student.note }
    setMarks(next)
  }, [query.data])

  const students = (query.data?.students ?? []).filter((student) => {
    const chosen = marks[student.studentId]?.status ?? student.status
    if (filter === 'all') return true
    // Keep a student on the unmarked list until the roster is saved, so a note can still be typed.
    if (filter === 'unmarked') return !student.status
    return chosen === filter
  })
  const absentOrLate = Object.values(marks).filter((mark) => mark.status === 'absent' || mark.status === 'late').length

  async function save() {
    const records = Object.entries(marks)
      .filter((entry): entry is [string, { status: AttendanceStatus; note: string }] => Boolean(entry[1].status))
      .map(([studentId, mark]) => ({ studentId, status: mark.status, note: mark.note }))
    if (!records.length) {
      setError('Mark at least one student before saving.')
      setConfirm(false)
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await api<{ message: string }>('/api/attendance', { method: 'POST', body: { classId, date, records } })
      setMessage(result.message)
      setConfirm(false)
      session.toast(result.message)
      query.reload()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Attendance could not be saved.')
      setConfirm(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{query.data?.className} · Room {query.data?.room}</p>
          <h1>Attendance roster</h1>
          <p className="lede">{formatDay(date)} · Guardian alerts are stored in the app only.</p>
        </div>
        <div className="actions">
          <label className="field">
            Class
            <select value={classId} onChange={(event) => setClassId(event.target.value)}>
              {classes.map((room) => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
        </div>
      </header>
      {message ? <div className="banner ok" role="status">{message}</div> : null}
      {query.data ? (
        <section className="stat-grid">
          <Card className="stat"><span>Present</span><strong>{query.data.summary.present}</strong></Card>
          <Card className="stat"><span>Absent</span><strong>{query.data.summary.absent}</strong></Card>
          <Card className="stat"><span>Late</span><strong>{query.data.summary.late}</strong></Card>
          <Card className="stat"><span>Excused</span><strong>{query.data.summary.excused}</strong></Card>
          <Card className="stat"><span>Unmarked</span><strong>{query.data.summary.unmarked}</strong></Card>
        </section>
      ) : null}
      <div className="between">
        <div className="chips" role="group" aria-label="Filter roster">
          {['all', 'present', 'absent', 'late', 'excused', 'unmarked'].map((item) => (
            <button key={item} type="button" className="chip" aria-pressed={filter === item} onClick={() => setFilter(item)}>
              {item}
            </button>
          ))}
        </div>
        {session.me?.user.role === 'teacher' ? (
          <Button
            variant="secondary"
            onClick={() =>
              setMarks((current) => {
                const next = { ...current }
                for (const student of query.data?.students ?? []) next[student.studentId] = { status: 'present', note: next[student.studentId]?.note ?? '' }
                return next
              })
            }
          >
            Mark all present
          </Button>
        ) : null}
      </div>
      {query.loading ? <LoadingBlock label="Loading roster" /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      <div className="roster">
        {students.map((student) => (
          <Card key={student.studentId} className="roster-row">
            <div>
              <strong>{student.displayName}</strong>
              <p className="meta">{student.studentNumber}</p>
              <p className="muted">{student.guardians.map((guardian) => `${guardian.name} (${guardian.relationship})`).join(', ') || 'No active guardian link'}</p>
            </div>
            <div className="status-picks" role="group" aria-label={`Status for ${student.displayName}`}>
              {STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  className="btn btn-secondary"
                  aria-pressed={marks[student.studentId]?.status === status}
                  disabled={session.me?.user.role !== 'teacher'}
                  onClick={() => setMarks((current) => ({ ...current, [student.studentId]: { status, note: current[student.studentId]?.note ?? '' } }))}
                >
                  {status}
                </button>
              ))}
            </div>
            <label className="field">
              Note
              <input
                className="note-input"
                value={marks[student.studentId]?.note ?? ''}
                disabled={session.me?.user.role !== 'teacher'}
                onChange={(event) =>
                  setMarks((current) => ({
                    ...current,
                    [student.studentId]: { status: current[student.studentId]?.status ?? null, note: event.target.value },
                  }))
                }
              />
            </label>
          </Card>
        ))}
      </div>
      {students.length === 0 && !query.loading ? <EmptyState title="No students in this filter" body="Choose another status or mark the roster." /> : null}
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      {session.me?.user.role === 'teacher' ? (
        <div className="actions">
          <Button onClick={() => setConfirm(true)}>Save attendance</Button>
        </div>
      ) : (
        <p className="banner info">This roster is read-only. Principals can review attendance. Teachers record it.</p>
      )}
      {confirm ? (
        <ConfirmDialog
          title="Save this attendance?"
          body={
            absentOrLate
              ? `${absentOrLate} absent or late marks will create in-app notifications for linked parents. No email or SMS is sent.`
              : 'This saves the roster in the diary. No email or SMS is sent.'
          }
          confirmLabel="Save roster"
          busy={busy}
          onConfirm={() => void save()}
          onClose={() => setConfirm(false)}
        />
      ) : null}
    </div>
  )
}

function History() {
  const session = useSession()
  const studentId = session.me?.user.role === 'parent' ? session.childId : ''
  const query = useApi<HistoryResponse>(`/api/attendance${studentId ? `?studentId=${studentId}` : ''}`)
  if (query.loading && !query.data) return <LoadingBlock label="Loading attendance" />
  if (query.error || !query.data) return <ErrorState message={query.error || 'Attendance unavailable'} onRetry={query.reload} />
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Attendance history</p>
          <h1>{query.data.student.displayName}</h1>
          <p className="lede">You can review marks. Only the assigned teacher can change them.</p>
        </div>
        {query.data.today ? <StatusBadge value={query.data.today.status} /> : <StatusBadge value={null} />}
      </header>
      {session.me?.user.role === 'parent' && session.me.children.length > 1 ? (
        <div className="chips">
          {session.me.children.map((child) => (
            <button key={child.id} type="button" className="child-pill" aria-pressed={child.id === session.childId} onClick={() => session.setChildId(child.id)}>
              {child.displayName}
            </button>
          ))}
        </div>
      ) : null}
      {query.data.items.length === 0 ? <EmptyState title="No attendance yet" body="Marks appear after the teacher saves the morning roster." /> : null}
      {query.data.items.map((item) => (
        <Card key={item.id}>
          <div className="between">
            <div>
              <strong>{formatShortDay(item.date)}</strong>
              <p className="muted">{item.className}</p>
              {item.note ? <p>{item.note}</p> : null}
            </div>
            <StatusBadge value={item.status} />
          </div>
        </Card>
      ))}
      <p className="meta">{query.data.deliveryLabel}</p>
    </div>
  )
}
