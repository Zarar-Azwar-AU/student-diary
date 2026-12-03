import { useEffect, useState } from 'react'
import { saveAttendance, cycleStatus } from '../lib/actions'
import { withTimeout, writeError } from '../lib/write'
import { dayLabel } from '../lib/format'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import type { AttendanceMark } from '../lib/types'
import { Badge, Card, statusTone, useToast } from '../components/ui'

export function Attendance() {
  const school = useSchool()
  const { profile, uid } = useSession()
  const toast = useToast()
  const classId = (profile?.role === 'parent' ? profile.childClassIds[0] : profile?.classIds[0]) || school.classes[0]?.id || ''
  const [activeClass, setActiveClass] = useState(classId)
  const roster = school.students.filter((student) => student.classId === activeClass)
  const existing = school.attendance.find((row) => row.classId === activeClass && row.date === school.today)
  const [marks, setMarks] = useState<Record<string, AttendanceMark>>({})
  const [busy, setBusy] = useState(false)
  useEffect(() => { setMarks(existing?.marks ?? {}) }, [existing, activeClass])
  const family = profile?.role === 'student' || profile?.role === 'parent'
  const familyIds = profile?.role === 'parent' ? profile.childIds : [profile?.studentId ?? '']
  const counts = { present: 0, late: 0, absent: 0, excused: 0 }
  if (family) {
    for (const mark of school.marks.filter((row) => row.date === school.today && familyIds.includes(row.studentId))) counts[mark.status] += 1
  } else {
    for (const mark of Object.values(marks)) counts[mark.status] += 1
  }
  const readOnly = profile?.role !== 'teacher'
  const rosterReady = roster.length > 0 && roster.some((student) => student.rollNo > 0)

  async function save() {
    if (!uid) return
    if (!rosterReady) {
      toast('The class roll is still loading.')
      return
    }
    setBusy(true)
    try {
      const notified = await withTimeout(saveAttendance({
        classId: activeClass,
        date: school.today,
        marks,
        previous: existing?.marks ?? {},
        actorId: uid,
        students: roster.map((student) => ({ id: student.id, fullName: student.fullName, parentUids: student.parentUids })),
      }))
      toast(`Saved. ${notified} guardian notices stored. No email or SMS was sent.`)
      school.refresh()
    } catch (reason) {
      toast(writeError(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--primary)]">{dayLabel(school.today)}</p>
          <h1 className="text-3xl font-bold text-[var(--navy)]">Attendance</h1>
        </div>
        {profile?.role === 'principal' || profile?.role === 'teacher' ? (
          <label className="text-sm font-medium">Class
            <select className="mt-1 block min-h-11 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3" value={activeClass} onChange={(event) => setActiveClass(event.target.value)}>
              {(profile.role === 'teacher' ? school.classes.filter((room) => profile.classIds.includes(room.id)) : school.classes).map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
            </select>
          </label>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2 text-sm font-semibold">
        <Badge tone="ok">{counts.present} present</Badge>
        <Badge tone="warn">{counts.late} late</Badge>
        <Badge tone="danger">{counts.absent} absent</Badge>
        <Badge tone="neutral">{counts.excused} excused</Badge>
      </div>
      {!readOnly ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 font-semibold" onClick={() => setMarks(Object.fromEntries(roster.map((student) => [student.id, { status: 'present' as const, note: marks[student.id]?.note ?? '' }])))}>Mark all present</button>
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white shadow-[var(--glow)] disabled:opacity-60" disabled={busy || !rosterReady} onClick={() => void save()}>{busy ? 'Saving…' : rosterReady ? 'Save & notify parents' : 'Loading roll…'}</button>
        </div>
      ) : <p className="text-sm text-[var(--muted)]">This roster is read-only for your role.</p>}
      {profile?.role === 'student' || profile?.role === 'parent' ? null : !rosterReady ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl bg-[var(--surface-2)]" />)}
        </div>
      ) : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {roster.map((student) => {
          const status = marks[student.id]?.status ?? null
          return (
            <button
              key={student.id}
              type="button"
              disabled={readOnly}
              className="rounded-2xl border-2 bg-[var(--surface)] p-3 text-left transition active:scale-95"
              style={{ borderColor: status === 'present' ? '#15803D' : status === 'late' ? '#B45309' : status === 'absent' ? '#B91C1C' : status === 'excused' ? '#64748B' : 'var(--border)' }}
              onClick={() => setMarks((current) => ({ ...current, [student.id]: { status: cycleStatus(status), note: current[student.id]?.note ?? '' } }))}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--fill)] text-sm font-bold text-white">{student.fullName.slice(0, 1)}</span>
              <strong className="mt-2 block">{student.fullName}</strong>
              <span className="text-xs text-[var(--muted)]">Roll {student.rollNo}</span>
              <span className="mt-2 block"><Badge tone={statusTone(status)}>{status ?? 'Tap to mark'}</Badge></span>
            </button>
          )
        })}
      </div>}
      {profile?.role === 'student' || profile?.role === 'parent' ? <History /> : null}
    </div>
  )
}

function History() {
  const school = useSchool()
  const { profile } = useSession()
  const ids = profile?.role === 'parent' ? profile.childIds : [profile?.studentId ?? '']
  const rows = school.marks
    .filter((row) => ids.includes(row.studentId))
    .sort((a, b) => b.date.localeCompare(a.date) || a.studentId.localeCompare(b.studentId))
    .slice(0, 16)
  return (
    <div className="space-y-2">
      <h2 className="font-semibold">Recent marks</h2>
      {rows.map((row) => (
        <Card key={row.id}><div className="flex items-center justify-between gap-2"><span>{school.students.find((student) => student.id === row.studentId)?.fullName ?? row.studentId} · {row.date}</span><Badge tone={statusTone(row.status)}>{row.status}</Badge></div></Card>
      ))}
    </div>
  )
}
