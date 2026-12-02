import { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, CountUp, Ring, statusTone } from '../components/ui'
import { dueChip, greeting, subjectColor } from '../lib/format'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import type { AttendanceStatus } from '../lib/types'

const TrendChart = lazy(() => import('./Charts').then((mod) => ({ default: mod.TrendChart })))
const Sparkline = lazy(() => import('./Charts').then((mod) => ({ default: mod.Sparkline })))

function countsOf(item: { pendingCount?: number; completeCount?: number; flaggedCount?: number }) {
  const complete = item.completeCount ?? 0
  const total = complete + (item.pendingCount ?? 0) + (item.flaggedCount ?? 0)
  return { complete, total }
}

function tally(marks: Record<string, { status: string }> = {}) {
  const counts = { present: 0, late: 0, absent: 0, excused: 0 }
  for (const mark of Object.values(marks)) {
    const status = mark.status as AttendanceStatus
    if (status in counts) counts[status] += 1
  }
  return counts
}

export function Today() {
  const { profile } = useSession()
  const school = useSchool()
  if (!profile) return null
  if (school.loading && school.classes.length === 0 && school.homework.length === 0 && school.stats.students === 0) {
    return (
      <div className="space-y-4" aria-hidden="true">
        <div className="h-28 animate-pulse rounded-3xl bg-[var(--surface-2)]" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--surface-2)]" />
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--surface-2)]" />
        </div>
      </div>
    )
  }
  if (profile.role === 'principal') return <Principal />
  if (profile.role === 'admin') return <AdminHome />
  if (profile.role === 'teacher') return <TeacherHome />
  if (profile.role === 'parent') return <ParentHome />
  return <StudentHome />
}

function Principal() {
  const school = useSchool()
  const { profile } = useSession()
  const days = [...new Set(school.attendance.map((row) => row.date))].sort().slice(-12)
  const trend = days.map((day) => {
    const rows = school.attendance.filter((row) => row.date === day)
    const counts = rows.map((row) => tally(row.marks))
    const present = counts.reduce((sum, row) => sum + row.present, 0)
    const total = counts.reduce((sum, row) => sum + row.present + row.late + row.absent + row.excused, 0)
    return { day: day.slice(5), v: total ? Math.round((present / total) * 100) : 0 }
  })
  const todayRows = school.attendance.filter((row) => row.date === school.today)
  const todayCounts = todayRows.reduce((sum, row) => {
    const item = tally(row.marks)
    return { present: sum.present + item.present, late: sum.late + item.late, absent: sum.absent + item.absent, excused: sum.excused + item.excused }
  }, { present: 0, late: 0, absent: 0, excused: 0 })
  const totalToday = todayCounts.present + todayCounts.late + todayCounts.absent + todayCounts.excused
  const homeworkTotals = school.homework.reduce((sum, item) => {
    const counts = countsOf(item)
    return { complete: sum.complete + counts.complete, total: sum.total + counts.total }
  }, { complete: 0, total: 0 })
  const complete = homeworkTotals.complete
  const pendingMeetings = school.meetings.filter((row) => row.response === 'pending').length
  const enrolled = school.stats.students || school.classes.reduce((sum, room) => sum + (room.studentCount ?? 0), 0) || school.students.length
  const heatDays = days.slice(-8)
  const [showCharts, setShowCharts] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShowCharts(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <div className="space-y-5" data-testid={school.loading ? undefined : 'diary-ready'}>
      <section className="rounded-3xl p-6 text-white" style={{ background: 'var(--hero)' }}>
        <p className="text-blue-100">{greeting(profile?.displayName ?? '')} · Term 2 · Lahore</p>
        <h1 className="mt-1 text-3xl font-bold">School pulse</h1>
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <Kpi label="Enrolled" value={enrolled} hint={`Across ${school.classes.length} classes`} light />
          <Kpi label="Today’s attendance" value={totalToday ? Math.round((todayCounts.present / totalToday) * 100) : 0} suffix="%" hint={`${todayCounts.absent} absent · ${todayCounts.late} late`} spark={showCharts ? trend : undefined} light />
          <Kpi label="Homework done" value={homeworkTotals.total ? Math.round((complete / homeworkTotals.total) * 100) : 0} suffix="%" hint={`${complete} of ${homeworkTotals.total}`} light />
          <Kpi label="Meetings waiting" value={pendingMeetings} hint="Parent replies still open" light />
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 font-semibold text-[var(--navy)]">Attendance trend</h2>
          <div className="h-56 w-full min-w-0">
            {showCharts ? (
              <Suspense fallback={<div className="h-full animate-pulse rounded-xl bg-[var(--surface-2)]" />}>
                <TrendChart data={trend} />
              </Suspense>
            ) : <div className="h-full rounded-xl bg-[var(--surface-2)]" />}
          </div>
        </Card>
        <Card className="flex flex-col items-center">
          <h2 className="mb-2 self-start font-semibold text-[var(--navy)]">Today</h2>
          <Ring {...todayCounts} />
          <p className="text-sm text-[var(--muted)]">Present, late, absent, excused</p>
        </Card>
      </div>
      <Card>
        <h2 className="mb-3 font-semibold text-[var(--navy)]">Class heatmap</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr><th className="p-1 text-left">Class</th>{heatDays.map((day) => <th key={day} className="p-1 text-[var(--muted)]">{day.slice(8)}</th>)}</tr></thead>
            <tbody>
              {[...school.classes].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).map((room) => (
                <tr key={room.id}>
                  <td className="py-1 pr-2 font-semibold">{room.name}</td>
                  {heatDays.map((day) => {
                    const row = school.attendance.find((item) => item.classId === room.id && item.date === day)
                    const counts = tally(row?.marks)
                    const total = counts.present + counts.late + counts.absent + counts.excused
                    const pct = total ? counts.present / total : 0
                    return <td key={day}><span title={`${room.name} ${day}: ${total ? Math.round(pct * 100) : 0}% present`} className="block h-7 rounded-md text-center text-[10px] leading-7 text-white" style={{ background: total ? `rgba(15,118,110,${0.25 + pct * 0.75})` : 'var(--surface-2)', color: pct > 0.65 ? '#ffffff' : '#172b4d' }}>{total ? Math.round(pct * 100) : ''}</span></td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Meetings</h2><Link to="/meetings" className="text-sm font-semibold">Schedule</Link></div>
          {school.meetings.map((meeting) => <p key={meeting.id} className="flex items-center justify-between gap-2 py-1 text-sm"><span>{meeting.title}</span><Badge tone={statusTone(meeting.response)}>{meeting.response}</Badge></p>)}
        </Card>
        <Card>
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Circulars</h2><Link to="/circulars" className="text-sm font-semibold">Open</Link></div>
          {school.announcements.map((item) => {
            const signed = item.signedCount ?? school.reads.filter((read) => read.announcementId === item.id && read.signedAt).length
            const parents = item.audienceCount || school.stats.guardians || 1
            return <div key={item.id} className="py-2"><p className="font-semibold">{item.title}</p><div className="mt-1 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--teal)]" style={{ width: `${Math.min(100, (signed / parents) * 100)}%` }} /></div><p className="text-xs text-[var(--muted)]">{signed} / {parents} guardians acknowledged</p></div>
          })}
        </Card>
      </div>
    </div>
  )
}

const Kpi = memo(function Kpi({ label, value, suffix = '', hint, spark, light }: { label: string; value: number; suffix?: string; hint: string; spark?: { day: string; v: number }[]; light?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${light ? 'bg-white/10' : 'bg-[var(--surface)]'}`}>
      <p className={`text-sm ${light ? 'text-blue-100' : 'text-[var(--muted)]'}`}>{label}</p>
      <p className="text-4xl font-bold tabular-nums"><CountUp value={value} />{suffix}</p>
      <p className={`text-sm ${light ? 'text-blue-100' : 'text-[var(--muted)]'}`}>{hint}</p>
      {spark ? <div className="mt-2 h-10 w-full min-w-0"><Suspense fallback={null}><Sparkline data={spark} /></Suspense></div> : null}
    </div>
  )
})

function TeacherHome() {
  const school = useSchool()
  const { profile } = useSession()
  const classId = profile?.classIds[0] ?? ''
  const room = school.classes.find((item) => item.id === classId)
  const roster = school.students.filter((student) => student.classId === classId)
  const today = school.attendance.find((row) => row.classId === classId && row.date === school.today)
  const questions = school.notifications.filter((item) => !item.readAt && item.title.startsWith('Question from'))
  return (
    <div className="space-y-5" data-testid={school.loading ? undefined : 'diary-ready'}>
      <div>
        <p className="text-sm font-semibold text-[var(--primary)]">{room?.name ?? 'Your class'} · Room {room?.room}</p>
        <h1 className="text-3xl font-bold text-[var(--navy)]">{greeting(profile?.displayName ?? '')}</h1>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Link to="/attendance" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 no-underline shadow-[var(--shadow)]">
          <p className="text-sm text-[var(--muted)]">Attendance</p>
          <p className="text-2xl font-bold text-[var(--navy)]">{today ? 'Saved' : 'Not marked yet'}</p>
          <p className="text-sm text-[var(--warning)]">{today ? 'Open the roster to update' : 'About 30 seconds for the whole class'}</p>
        </Link>
        <Card><p className="text-sm text-[var(--muted)]">Homework live</p><p className="text-2xl font-bold"><CountUp value={school.homework.length} /></p></Card>
        <Card><p className="text-sm text-[var(--muted)]">Open questions</p><p className="text-2xl font-bold"><CountUp value={questions.length} /></p>{questions[0] ? <Link to={questions[0].href}>Open the latest question</Link> : <p className="text-sm text-[var(--muted)]">None waiting</p>}</Card>
      </div>
      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Class grid</h2><Link to="/attendance" className="rounded-[10px] bg-[var(--fill)] px-3 py-2 text-sm font-semibold text-white no-underline">Mark attendance</Link></div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {roster.map((student) => (
            <div key={student.id} className="rounded-2xl bg-[var(--surface-2)] p-2 text-center text-xs font-semibold">
              <AvatarDot name={student.fullName} />
              {student.fullName.split(' ')[0]}
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-3">
        {school.homework.map((item) => {
          const counts = countsOf(item)
          const done = counts.complete
          const total = counts.total || roster.length
          return (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: subjectColor[item.subject] ?? '#2563EB' }}>{item.subject}</span>
                  <h3 className="mt-1 text-lg font-semibold">{item.title}</h3>
                </div>
                <Badge tone={dueChip(item.dueAt).tone}>{dueChip(item.dueAt).text}</Badge>
              </div>
              <div className="mt-3 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--fill)]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
              <p className="mt-1 text-sm text-[var(--muted)]">{done}/{total} done</p>
              <Link to={`/homework/${item.id}`} className="mt-2 inline-block text-sm font-semibold">Open</Link>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function AvatarDot({ name }: { name: string }) {
  return <span className="mx-auto mb-1 grid h-10 w-10 place-items-center rounded-full bg-[var(--fill)] text-xs font-bold text-white">{name.slice(0, 1)}</span>
}

function StudentHome() {
  const school = useSchool()
  const { profile } = useSession()
  const mine = school.submissions.filter((row) => row.studentId === profile?.studentId)
  const stars = school.kudos.filter((row) => row.studentId === profile?.studentId)
  return (
    <div className="space-y-5" data-testid={school.loading ? undefined : 'diary-ready'}>
      <section className="rounded-3xl p-6 text-white" style={{ background: 'var(--hero)' }}>
        <h1 className="text-3xl font-bold">{greeting(profile?.displayName ?? '')}</h1>
        <p className="text-blue-100">{stars.length} kudos stars · private questions stay with your teacher</p>
      </section>
      <div className="grid gap-3">
        {school.homework.map((item) => {
          const sub = mine.find((row) => row.homeworkId === item.id)
          return (
            <Card key={item.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: subjectColor[item.subject] ?? '#2563EB' }}>{item.subject}</span>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                </div>
                <Badge tone={sub?.state === 'complete' ? 'ok' : dueChip(item.dueAt).tone}>{sub?.state === 'complete' ? 'Done' : dueChip(item.dueAt).text}</Badge>
              </div>
              <Link to={`/homework/${item.id}`} className="mt-2 inline-block font-semibold">Open</Link>
            </Card>
          )
        })}
      </div>
      {school.notes[0] ? <Card><h2 className="font-semibold">Latest note</h2><p className="mt-1">{school.notes[0].body}</p></Card> : null}
    </div>
  )
}

function ParentHome() {
  const school = useSchool()
  const { profile } = useSession()
  const [childId, setChildId] = useState(profile?.childIds[0] ?? '')
  const child = school.students.find((student) => student.id === childId) ?? school.students[0]
  const mark = school.marks.find((row) => row.studentId === child?.id && row.date === school.today)
  const homework = school.homework.filter((item) => item.classId === child?.classId)
  const timeline = useMemo(() => {
    if (!child) return []
    return [
      ...homework.map((item) => ({ id: item.id, kind: 'Homework', title: item.title, at: item.dueAt })),
      ...school.notes.filter((note) => note.studentId === child.id).map((note) => ({ id: note.id, kind: 'Note', title: note.body, at: note.createdAt })),
      ...school.kudos.filter((star) => star.studentId === child.id).map((star) => ({ id: star.id, kind: 'Star', title: `${star.category}: ${star.note}`, at: star.createdAt })),
    ].sort((a, b) => b.at.localeCompare(a.at))
  }, [child, homework, school.notes, school.kudos])
  return (
    <div className="space-y-5" data-testid={school.loading ? undefined : 'diary-ready'}>
      <h1 className="text-3xl font-bold text-[var(--navy)]">{greeting(profile?.displayName ?? '')}</h1>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a child">
        {school.students.map((student) => (
          <button key={student.id} type="button" aria-pressed={student.id === child?.id} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${student.id === child?.id ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]' : 'border-[var(--border)]'}`} onClick={() => setChildId(student.id)}>
            <AvatarDot name={student.fullName} />
            <span className="text-left"><strong className="block text-sm">{student.fullName.split(' ')[0]}</strong><span className="text-xs">{school.classes.find((room) => room.id === student.classId)?.name}</span></span>
          </button>
        ))}
      </div>
      <Card>
        <p className="text-sm font-semibold text-[var(--primary)]">Today</p>
        <h2 className="text-2xl font-bold">{child?.fullName}</h2>
        <p className="mt-2">Attendance: <Badge tone={statusTone(mark?.status)}>{mark?.status ?? (child?.classId === 'class_5b' ? 'Not marked yet' : 'No mark')}</Badge></p>
        <p className="mt-2 text-sm text-[var(--muted)]">{homework.filter((item) => school.submissions.find((row) => row.homeworkId === item.id && row.studentId === child?.id)?.state !== 'complete').length} homework items still open</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/meetings" className="rounded-[10px] bg-[var(--fill)] px-3 py-2 text-sm font-semibold text-white no-underline">Review meetings</Link>
          <Link to="/circulars" className="rounded-[10px] border border-[var(--border)] px-3 py-2 text-sm font-semibold no-underline">Sign circular</Link>
        </div>
      </Card>
      <div className="space-y-3">
        <h2 className="font-semibold">Child timeline</h2>
        {timeline.map((item) => (
          <div key={item.id} className="flex gap-3">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: item.kind === 'Star' ? '#F59E0B' : item.kind === 'Note' ? '#7C3AED' : '#2563EB' }} />
            <Card className="flex-1"><p className="text-xs font-bold uppercase text-[var(--muted)]">{item.kind} · {child?.fullName}</p><p>{item.title}</p><p className="text-xs text-[var(--muted)]">{item.at.slice(0, 10)}</p></Card>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminHome() {
  const school = useSchool()
  const parents = school.stats.guardians
  const pending = school.stats.inactive
  const people = school.stats.people
  const students = school.stats.students
  return (
    <div className="space-y-5" data-testid={school.loading ? undefined : 'diary-ready'}>
      <section className="rounded-3xl p-6 text-white" style={{ background: 'var(--hero)' }}>
        <h1 className="text-3xl font-bold">IT console</h1>
        <p className="text-blue-100">Import the school from Excel. Attendance and progress notes stay with teachers.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <Kpi label="People" value={people} hint={`${students} students · ${parents} parents`} light />
          <Kpi label="Classes" value={school.classes.length} hint="Homeroom sections" light />
          <Kpi label="Inactive" value={pending} hint="Accounts waiting" light />
          <Kpi label="Students" value={students} hint="Fictional roster" light />
        </div>
      </section>
      <Card>
        <h2 className="text-xl font-semibold">Import from Excel</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Classes, teachers, students, guardians, or attendance. Validation runs before anything is written.</p>
        <Link to="/import" className="mt-3 inline-block rounded-[10px] bg-[var(--fill)] px-4 py-2 font-semibold text-white no-underline shadow-[var(--glow)]">Open import wizard</Link>
      </Card>
    </div>
  )
}
