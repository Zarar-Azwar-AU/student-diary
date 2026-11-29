import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { acknowledge, audit, createAnnouncement, createKudos, createMeeting, createNote, markRead, notifyMany, respondMeeting } from '../lib/actions'
import { when } from '../lib/format'
import { db } from '../lib/firebase'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import { SIMULATED } from '../lib/types'
import { resetDemoData } from '../seed/reset'
import { Badge, Card, Field, Modal, inputClass, statusTone, useToast } from '../components/ui'
import { arrayUnion, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { initializeApp, getApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth'

function SignPad() {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    context.strokeStyle = '#172B4D'
    context.lineWidth = 2
    const point = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) }
    }
    const start = (event: PointerEvent) => { drawing.current = true; const p = point(event); context.beginPath(); context.moveTo(p.x, p.y) }
    const move = (event: PointerEvent) => { if (!drawing.current) return; const p = point(event); context.lineTo(p.x, p.y); context.stroke() }
    const end = () => { drawing.current = false }
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    return () => {
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
    }
  }, [])
  return <canvas id="sign-pad" ref={ref} width={320} height={80} className="mt-3 w-full touch-none rounded-xl border border-[var(--border)] bg-[var(--surface-2)]" aria-label="Signature" />
}

export function Circulars() {
  const school = useSchool()
  const { profile, uid } = useSession()
  const toast = useToast()
  const [open, setOpen] = useState<string | null>(null)
  const [name, setName] = useState(profile?.displayName ?? '')
  const [checked, setChecked] = useState(false)
  const visible = school.announcements.filter((item) => item.scope === 'school' || profile?.classIds.includes(item.classId ?? '') || profile?.childClassIds.includes(item.classId ?? '') || profile?.role === 'principal' || profile?.role === 'admin')
  const parents = Math.max(1, school.users.filter((user) => user.role === 'parent').length || school.reads.filter((read) => read.announcementId === 'ann_trip').length + 1)
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Circulars</h1>
      {(profile?.role === 'principal' || profile?.role === 'teacher') ? <AnnouncementForm /> : null}
      {visible.map((item) => {
        const mine = school.reads.find((read) => read.announcementId === item.id && read.uid === uid)
        const signed = school.reads.filter((read) => read.announcementId === item.id && read.signedAt).length
        return (
          <Card key={item.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{item.title}</h2>
                <p className="mt-1 text-sm">{item.body}</p>
              </div>
              {item.requiresAck ? <Badge tone={mine?.signedAt ? 'ok' : 'warn'}>{mine?.signedAt ? 'Signed' : 'Action needed'}</Badge> : <Badge>FYI</Badge>}
            </div>
            {(profile?.role === 'principal' || profile?.role === 'admin') ? <p className="mt-2 text-sm text-[var(--muted)]">{signed} / {parents} guardians acknowledged · {item.createdAt.slice(0, 10)}</p> : <p className="mt-2 text-xs text-[var(--muted)]">{item.createdAt.slice(0, 10)}</p>}
            {(profile?.role === 'principal' || profile?.role === 'admin') ? <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--teal)]" style={{ width: `${Math.min(100, (signed / parents) * 100)}%` }} /></div> : null}
            {profile?.role === 'parent' && item.requiresAck && !mine?.signedAt ? <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white" onClick={() => setOpen(item.id)}>Acknowledge & sign</button> : null}
          </Card>
        )
      })}
      {open ? (
        <Modal title="Acknowledge this circular" onClose={() => setOpen(null)}>
          <p className="text-sm text-[var(--muted)]">Typing your name stores a diary receipt. It is not a legal e-sign service, and no email is sent.</p>
          <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /> I have read this notice and I am the linked guardian.</label>
          <SignPad />
          <Field label="Type your full name"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
          <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white disabled:opacity-50" disabled={!checked || name.trim().length < 3} onClick={() => {
            if (!uid) return
            void acknowledge({ announcementId: open, uid, studentId: profile?.childIds[0] ?? null, signature: name.trim() }).then(() => { toast('Signed. The receipt is stored in the diary.'); setOpen(null); school.refresh() })
          }}>Confirm signature</button>
        </Modal>
      ) : null}
    </div>
  )
}

function AnnouncementForm() {
  const { profile, uid } = useSession()
  const school = useSchool()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [requiresAck, setRequiresAck] = useState(profile?.role === 'principal')
  return (
    <Card>
      <h2 className="font-semibold">Publish</h2>
      <form className="mt-2 grid gap-2" onSubmit={(event) => {
        event.preventDefault()
        if (title.trim().length < 3 || body.trim().length < 10 || !uid) return
        const scope = profile?.role === 'teacher' ? 'class' : 'school'
        const classId = profile?.role === 'teacher' ? profile.classIds[0] : null
        const parentIds = scope === 'school'
          ? school.users.filter((user) => user.role === 'parent').map((user) => user.id)
          : [...new Set(school.students.filter((student) => student.classId === classId).flatMap((student) => student.parentUids))]
        const published = title.trim()
        void createAnnouncement({
          scope, classId, title: published, body, requiresAck: profile?.role === 'principal' && requiresAck, authorId: uid,
        }).then((announcementId) => notifyMany(parentIds.map((parentUid) => ({
          uid: parentUid, classId, kind: 'circular' as const, priority: requiresAck ? 'action' : 'fyi', title: `Circular: ${published}`, body: 'A new circular is in the diary.', href: '/circulars',
        }))).then(() => announcementId)).then((announcementId) => audit(uid, 'circular.publish', published, { classId: scope === 'class' ? classId : null, announcementId })).then(() => { toast('Circular published. No email was sent.'); setTitle(''); setBody(''); school.refresh() })
      }}>
        <input className={inputClass} placeholder="Title" value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" />
        <textarea className={inputClass} placeholder="Notice" value={body} onChange={(event) => setBody(event.target.value)} aria-label="Notice" />
        {profile?.role === 'principal' ? <label className="text-sm"><input type="checkbox" checked={requiresAck} onChange={(event) => setRequiresAck(event.target.checked)} /> Ask guardians to acknowledge</label> : null}
        <button className="min-h-11 rounded-[10px] bg-[var(--primary)] font-semibold text-white" type="submit">Publish</button>
      </form>
    </Card>
  )
}

export function Meetings() {
  const school = useSchool()
  const { profile, uid } = useSession()
  const toast = useToast()
  const [title, setTitle] = useState('Parent check-in')
  const [studentId, setStudentId] = useState(school.students[0]?.id ?? '')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('15:00')
  const [location, setLocation] = useState('Room 104')
  const [teacherId, setTeacherId] = useState('')
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Meetings</h1>
      {school.meetings.map((meeting) => (
        <Card key={meeting.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">{meeting.title}</h2>
              <p className="text-sm text-[var(--muted)]">{when(meeting.startsAt)} · {meeting.location} · {meeting.agenda}</p>
            </div>
            <Badge tone={statusTone(meeting.response)}>{meeting.response}</Badge>
          </div>
          {profile?.role === 'parent' ? (
            <div className="mt-3 flex gap-2">
              <button type="button" className="min-h-11 rounded-[10px] bg-[var(--primary)] px-3 font-semibold text-white" onClick={() => void respondMeeting(meeting.id, 'accepted', meeting.scheduledBy).then(() => { toast('Accepted. No email was sent.'); school.refresh() })}>Accept</button>
              <button type="button" className="min-h-11 rounded-[10px] bg-[var(--danger)] px-3 font-semibold text-white" onClick={() => void respondMeeting(meeting.id, 'declined', meeting.scheduledBy).then(() => { toast('Declined. No email was sent.'); school.refresh() })}>Decline</button>
            </div>
          ) : null}
        </Card>
      ))}
      {(profile?.role === 'principal' || profile?.role === 'teacher') ? (
        <Card>
          <h2 className="font-semibold">Schedule</h2>
          <form className="mt-2 grid gap-2" onSubmit={(event) => {
            event.preventDefault()
            const student = school.students.find((item) => item.id === studentId)
            if (!student || !uid) return
            const parentId = student.parentUids[0]
            const room = school.classes.find((item) => item.id === student.classId)
            const teacher = teacherId || (profile.role === 'teacher' ? uid : room?.leadTeacherId ?? '')
            if (!date || !time || !location || !teacher) return
            const start = new Date(`${date}T${time}:00`).toISOString()
            void createMeeting({
              classId: student.classId, title, studentId, parentId, teacherId: teacher, scheduledBy: uid,
              startsAt: start, endsAt: start, location, agenda: 'A short check-in.',
            }).then(() => notifyMany([{ uid: parentId, classId: student.classId, kind: 'meeting', priority: 'action', title: `Meeting: ${title.trim()}`, body: 'Accept or decline in Meetings.', href: '/meetings' }])).then(() => audit(uid, 'meeting.schedule', title.trim(), { classId: student.classId, studentId: student.id })).then(() => { toast('Invitation stored. No email was sent.'); school.refresh() })
          }}>
            <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" />
            <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
            <input className={inputClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Date" />
            <input className={inputClass} type="time" value={time} onChange={(event) => setTime(event.target.value)} aria-label="Time" />
            <input className={inputClass} value={location} onChange={(event) => setLocation(event.target.value)} aria-label="Location" />
            <select className={inputClass} value={teacherId} onChange={(event) => setTeacherId(event.target.value)} aria-label="Teacher">
              <option value="">Class teacher</option>
              {uniquePeople(school.users.filter((user) => user.role === 'teacher')).map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}
            </select>
            <button className="min-h-11 rounded-[10px] bg-[var(--primary)] font-semibold text-white" type="submit">Send invitation</button>
          </form>
        </Card>
      ) : null}
    </div>
  )
}

export function Notes() {
  const school = useSchool()
  const { profile, uid } = useSession()
  const toast = useToast()
  const [params] = useSearchParams()
  const [studentId, setStudentId] = useState(params.get('student') || school.students[0]?.id || 'stu_saad')
  const [starStudentId, setStarStudentId] = useState(params.get('student') || school.students[0]?.id || 'stu_saad')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState<'Helpful' | 'Creative' | 'Leadership' | 'Kindness'>('Helpful')
  const visible = params.get('student') ? school.notes.filter((note) => note.studentId === params.get('student')) : school.notes
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Notes & kudos</h1>
      <div className="flex flex-wrap gap-2">{school.kudos.map((star) => <Badge key={star.id} tone="warn">★ {star.category} · {school.students.find((student) => student.id === star.studentId)?.fullName ?? star.studentId}</Badge>)}</div>
      {visible.map((note) => <Card key={note.id}><p className="text-xs font-bold uppercase text-[var(--violet)]">{school.students.find((student) => student.id === note.studentId)?.fullName ?? note.studentId} · {note.subject} · {note.createdAt.slice(0, 10)}</p><p>{note.body}</p></Card>)}
      {profile?.role === 'teacher' ? (
        <Card>
          <h2 className="font-semibold">Add a note or a star</h2>
          <form className="mt-2 grid gap-2" onSubmit={(event) => {
            event.preventDefault()
            const student = school.students.find((item) => item.id === studentId)
            if (!student || !uid || body.trim().length < 10) return
            void createNote({ studentId, classId: student.classId, teacherId: uid, subject: 'General', body }).then(() => audit(uid, 'note.save', student.fullName, { classId: student.classId, studentId: student.id })).then(() => { toast('Note saved.'); setBody(''); school.refresh() })
          }}>
            <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
            <textarea className={inputClass} value={body} onChange={(event) => setBody(event.target.value)} aria-label="Note" />
            <button className="min-h-11 rounded-[10px] border border-[var(--border)] font-semibold" type="submit">Save note</button>
          </form>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault()
            const student = school.students.find((item) => item.id === starStudentId)
            if (!student || !uid) return
            void createKudos({ studentId: starStudentId, classId: student.classId, teacherId: uid, category, note: 'A positive moment today.' }).then(() => audit(uid, 'kudos.save', student.fullName, { classId: student.classId, studentId: student.id })).then(() => { toast('Star given. Positive only.'); school.refresh() })
          }}>
            <select className={inputClass} value={starStudentId} onChange={(event) => setStarStudentId(event.target.value)} aria-label="Student for star">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
            <select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value as typeof category)} aria-label="Star category">{['Helpful', 'Creative', 'Leadership', 'Kindness'].map((item) => <option key={item}>{item}</option>)}</select>
            <button className="min-h-11 rounded-[10px] bg-amber-500 px-4 font-semibold text-amber-950" type="submit">Give a star</button>
          </form>
        </Card>
      ) : null}
    </div>
  )
}

export function NotificationsPage() {
  const school = useSchool()
  const groups = ['urgent', 'action', 'fyi'] as const
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Notifications</h1>
      <p className="text-sm text-[var(--muted)]">{SIMULATED}</p>
      <button type="button" className="text-sm font-semibold text-[var(--primary)]" onClick={() => void Promise.all(school.notifications.filter((item) => !item.readAt).map((item) => markRead(item.id)))}>Mark all read</button>
      {groups.map((priority) => (
        <section key={priority}>
          <h2 className="mb-2 text-sm font-bold uppercase text-[var(--muted)]">{priority === 'fyi' ? 'FYI' : priority}</h2>
          {school.notifications.filter((item) => item.priority === priority).map((item) => (
            <Card key={item.id}>
              <div className="flex items-start justify-between gap-2">
                <div><strong>{item.title}</strong><p className="text-sm">{item.body}</p><p className="text-xs text-[var(--muted)]">{item.deliveryLabel}</p></div>
                {!item.readAt ? <button type="button" className="text-sm font-semibold text-[var(--primary)]" onClick={() => void markRead(item.id)}>Mark read</button> : <Badge>Read</Badge>}
              </div>
            </Card>
          ))}
        </section>
      ))}
    </div>
  )
}

function uniquePeople<T extends { id: string; email: string }>(rows: T[]) {
  const byEmail = new Map<string, T>()
  for (const row of rows) {
    const current = byEmail.get(row.email)
    if (!current || current.id.startsWith('uid_')) byEmail.set(row.email, row)
  }
  return [...new Map([...byEmail.values()].map((row) => [row.id, row])).values()]
}

export function AdminPage() {
  const school = useSchool()
  const { uid } = useSession()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const parents = uniquePeople(school.users.filter((user) => user.role === 'parent'))
  const teachers = uniquePeople(school.users.filter((user) => user.role === 'teacher'))
  const [parentId, setParentId] = useState(parents[0]?.id ?? '')
  const [studentId, setStudentId] = useState(school.students[0]?.id ?? '')
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? '')
  const [classId, setClassId] = useState(school.classes[0]?.id ?? '')
  const [asLead, setAsLead] = useState(false)
  useEffect(() => {
    if (!parentId && parents[0]) setParentId(parents[0].id)
    if (!studentId && school.students[0]) setStudentId(school.students[0].id)
    if (!teacherId && teachers[0]) setTeacherId(teachers[0].id)
    if (!classId && school.classes[0]) setClassId(school.classes[0].id)
  }, [parentId, studentId, teacherId, classId, parents, school.students, teachers, school.classes])
  const fail = (reason: unknown) => toast(reason instanceof Error ? reason.message : 'That change was not saved.')
  const [year, setYear] = useState('2026–27')
  const [term, setTerm] = useState('Term 2')
  const people = school.users.filter((user) => user.displayName.toLowerCase().includes(q.toLowerCase()) || user.email.toLowerCase().includes(q.toLowerCase()))
  const pageSize = 15
  const slice = people.slice(page * pageSize, page * pageSize + pageSize)
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">People & links</h1>
      <input className={inputClass} placeholder="Search people" value={q} onChange={(event) => { setQ(event.target.value); setPage(0) }} aria-label="Search people" />
      <div className="grid gap-2">
        {slice.map((user) => (
          <Card key={user.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{user.displayName}</strong>
                <p className="text-xs text-[var(--muted)]">{user.email} · {user.role}</p>
                {user.childIds.length ? <p className="text-xs">Children: {user.childIds.map((id) => school.students.find((student) => student.id === id)?.fullName ?? id).join(', ')}</p> : null}
                {user.classIds.length ? <p className="text-xs">Classes: {user.classIds.join(', ')}</p> : null}
              </div>
              <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 text-sm font-semibold" onClick={() => void updateDoc(doc(db, 'users', user.id), { active: !user.active }).then(() => { toast(user.active ? 'Account deactivated.' : 'Account active.'); school.refresh() })}>{user.active ? 'Deactivate' : 'Activate'}</button>
            </div>
          </Card>
        ))}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <button type="button" className="min-h-11 rounded-[10px] border px-3" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button>
        <span>{page + 1} / {Math.max(1, Math.ceil(people.length / pageSize))}</span>
        <button type="button" className="min-h-11 rounded-[10px] border px-3" disabled={(page + 1) * pageSize >= people.length} onClick={() => setPage((value) => value + 1)}>Next</button>
      </div>
      <Card>
        <h2 className="font-semibold">Link a guardian</h2>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          <select className={inputClass} value={parentId} onChange={(event) => setParentId(event.target.value)} aria-label="Guardian">{school.users.filter((user) => user.role === 'parent').map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}</select>
          <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student to link">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--primary)] font-semibold text-white disabled:opacity-60" disabled={!parentId || !studentId} onClick={() => {
            const parent = school.users.find((user) => user.id === parentId)
            const student = school.students.find((item) => item.id === studentId)
            if (!parent || !student || !uid) return
            void updateDoc(doc(db, 'users', parent.id), { childIds: arrayUnion(student.id), childClassIds: arrayUnion(student.classId) })
              .then(() => updateDoc(doc(db, 'students', student.id), { parentUids: arrayUnion(parent.id) }))
              .then(() => audit(uid, 'guardian.link', `Linked ${parent.displayName} to ${student.fullName}`, { studentId: student.id, parentUid: parent.id }))
              .then(() => { toast('Guardian linked.'); school.refresh() })
              .catch(fail)
          }}>Link</button>
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold">Assign a teacher</h2>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          <select className={inputClass} value={teacherId} onChange={(event) => setTeacherId(event.target.value)} aria-label="Teacher">{teachers.map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}</select>
          <select className={inputClass} value={classId} onChange={(event) => setClassId(event.target.value)} aria-label="Class">{school.classes.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={asLead} onChange={(event) => setAsLead(event.target.checked)} /> Set as lead</label>
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--primary)] font-semibold text-white disabled:opacity-60" disabled={!teacherId || !classId} onClick={() => {
            const teacher = school.users.find((user) => user.id === teacherId)
            const room = school.classes.find((item) => item.id === classId)
            if (!teacher || !room || !uid) return
            const classUpdate: { teacherIds: ReturnType<typeof arrayUnion>; leadTeacherId?: string } = { teacherIds: arrayUnion(teacher.id) }
            if (asLead) classUpdate.leadTeacherId = teacher.id
            void updateDoc(doc(db, 'users', teacher.id), { classIds: arrayUnion(room.id) })
              .then(() => updateDoc(doc(db, 'classes', room.id), classUpdate))
              .then(() => audit(uid, 'teacher.assign', `Assigned ${teacher.displayName} to ${room.name}`, { classId: room.id, teacherUid: teacher.id }))
              .then(() => { toast(asLead ? 'Teacher assigned as lead.' : 'Teacher assigned.'); school.refresh() })
              .catch(fail)
          }}>Assign</button>
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold">School year</h2>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          <input className={inputClass} value={year} onChange={(event) => setYear(event.target.value)} aria-label="Academic year" />
          <input className={inputClass} value={term} onChange={(event) => setTerm(event.target.value)} aria-label="Term" />
          <button type="button" className="min-h-11 rounded-[10px] border font-semibold" onClick={() => {
            if (!uid) return
            void setDoc(doc(db, 'schools', 'oakridge'), { name: 'Oakridge Academy', academicYear: year, term, city: 'Lahore' }, { merge: true })
              .then(() => audit(uid, 'school.settings', 'Updated the school year.'))
              .then(() => toast('School settings saved.'))
              .catch(fail)
          }}>Save settings</button>
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold">Activity log</h2>
        <div className="mt-2 space-y-2">
          {[...school.auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12).map((entry) => <p key={entry.id} className="text-sm"><strong>{entry.action}</strong> · {entry.detail} · {entry.createdAt.slice(0, 16).replace('T', ' ')}</p>)}
          {school.auditLogs.length === 0 ? <p className="text-sm text-[var(--muted)]">No activity yet.</p> : null}
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold text-[var(--danger)]">Reset demo data</h2>
        <p className="text-sm text-[var(--muted)]">Restores the fictional Oakridge roster. Auth logins stay. No email is sent. Demo accounts stay signed in.</p>
        {confirm ? <p className="mt-2 text-sm">Replace the shared diary with the seeded Oakridge roster?</p> : null}
        <div className="mt-2 flex gap-2">
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--danger)] px-4 font-semibold text-white disabled:opacity-60" disabled={busy} onClick={() => {
            if (!confirm) { setConfirm(true); return }
            if (!uid) return
            setBusy(true)
            void resetDemoData(db, uid).then((count) => toast(`Demo data reset (${count} writes).`)).catch((reason: unknown) => toast(reason instanceof Error ? reason.message : 'Reset failed.')).finally(() => { setBusy(false); setConfirm(false); school.refresh() })
          }}>{busy ? 'Resetting…' : confirm ? 'Yes, reset the diary' : 'Reset demo data'}</button>
          {confirm && !busy ? <button type="button" className="min-h-11 rounded-[10px] border px-4 font-semibold" onClick={() => setConfirm(false)}>Cancel</button> : null}
        </div>
      </Card>
    </div>
  )
}

const TEMPLATES = ['classes', 'teachers', 'students', 'parents', 'attendance'] as const
type ImportType = typeof TEMPLATES[number]

const REQUIRED: Record<ImportType, string[]> = {
  classes: ['class_code', 'grade', 'section'],
  teachers: ['teacher_email', 'full_name'],
  students: ['student_id', 'full_name', 'class_code'],
  parents: ['parent_email', 'full_name', 'student_ids'],
  attendance: ['date', 'student_id', 'status'],
}

export function ImportWizard() {
  const school = useSchool()
  const { uid } = useSession()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [type, setType] = useState<ImportType>('students')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<Record<string, string>[]>([])
  const [map, setMap] = useState<Record<string, string>>({})
  const [createLogins, setCreateLogins] = useState(false)
  const [progress, setProgress] = useState(0)
  const [fileError, setFileError] = useState('')

  function download(kind: 'csv' | 'xlsx') {
    const columns = [...REQUIRED[type], type === 'classes' ? 'room' : type === 'students' ? 'roll_no' : 'note'].filter(Boolean)
    const sample = [Object.fromEntries(columns.map((column) => [column, column === 'status' ? 'P' : column.includes('email') ? 'new.person@oakridge.test' : column === 'date' ? '2026-11-20' : 'sample']))]
    if (kind === 'csv') {
      const csv = [columns.join(','), columns.map((column) => sample[0][column]).join(',')].join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${type}-template.csv`
      link.click()
      URL.revokeObjectURL(url)
      return
    }
    const sheet = XLSX.utils.json_to_sheet(sample)
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, type)
    XLSX.writeFile(book, `${type}-template.xlsx`)
  }

  function ingest(file: File) {
    setFileError('')
    if (!/\.(csv|xlsx|xls)$/i.test(file.name)) { setFileError('That file is not a spreadsheet. Upload a CSV or Excel file.'); return }
    if (file.size > 5 * 1024 * 1024) { setFileError('Files must be 5 MB or smaller.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const book = XLSX.read(reader.result, { type: 'array' })
        const sheet = book.Sheets[book.SheetNames[0]]
        if (!sheet) { setFileError('That file is not a spreadsheet.'); return }
        const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '', raw: false })
        if (json.length === 0) { setFileError('That spreadsheet has no data rows.'); setRows([]); setStep(1); return }
        const keys = Object.keys(json[0] ?? {})
        setHeaders(keys)
        setRows(json)
        const next: Record<string, string> = {}
        for (const required of REQUIRED[type]) {
          next[required] = keys.find((key) => key.toLowerCase().replace(/[^a-z0-9]+/g, '_') === required) ?? keys.find((key) => key.toLowerCase().replace(/\s+/g, '_') === required) ?? ''
        }
        setMap(next)
        setStep(2)
      } catch {
        setFileError('That file is not a spreadsheet.')
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const preview = useMemo(() => {
    const seen = new Set<string>()
    return rows.map((row, index) => {
      const errors: Record<string, string> = {}
      const valueOf = (field: string) => String(row[map[field] || field] ?? '').trim()
      for (const field of REQUIRED[type]) {
        const value = valueOf(field)
        if (!value) errors[field] = 'Required'
        if (field.includes('email') && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field] = 'Invalid email'
        if (field === 'date' && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors[field] = 'Use YYYY-MM-DD'
        if (field === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
          const [year, month, day] = value.split('-').map(Number)
          const parsed = new Date(Date.UTC(year, month - 1, day))
          if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) errors[field] = 'Impossible date'
        }
        if (field === 'status' && value && !['P', 'A', 'L', 'E'].includes(value.toUpperCase())) errors[field] = 'Use P, A, L, or E'
        if (field === 'class_code' && value && !school.classes.some((room) => room.code === value) && type !== 'classes') errors[field] = 'Unknown class'
        if (field === 'student_id' && type === 'attendance' && value && !school.students.some((student) => student.id === value || student.studentCode === value)) errors[field] = 'Unknown student'
        if ((field === 'student_id' || field.includes('email')) && value) {
          const key = `${field}:${value.toLowerCase()}`
          if (seen.has(key)) errors[field] = 'Duplicate in this file'
          seen.add(key)
        }
      }
      const roll = String(row[map.roll_no || 'roll_no'] ?? '').trim()
      if (type === 'students' && roll && !/^\d+$/.test(roll)) errors.roll_no = 'Roll number must be a number'
      const linked = valueOf('student_ids')
      if (type === 'parents' && linked) {
        const unknown = linked.split(';').map((item) => item.trim()).filter(Boolean).filter((code) => !school.students.some((student) => student.id === code || student.studentCode === code))
        if (unknown.length) errors.student_ids = 'Unknown student'
      }
      return { index, errors, valid: Object.keys(errors).length === 0 }
    })
  }, [rows, map, type, school.classes, school.students])

  async function commit() {
    if (!uid) return
    const valid = rows.filter((_, index) => preview[index]?.valid)
    if (valid.length === 0) { toast('Nothing valid to import.'); return }
    if (type === 'attendance') {
      toast(`${valid.length} attendance rows checked. Attendance stays with the class teacher, so nothing was written.`)
      setStep(3)
      return
    }
    setProgress(8)
    const batch = writeBatch(db)
    let count = 0
    for (const row of valid) {
      const value = (field: string) => String(row[map[field] || field] ?? '').trim()
      if (type === 'classes') {
        const code = value('class_code')
        const id = `class_${code.toLowerCase().replace(/[^a-z0-9]+/g, '')}`
        const teacher = school.users.find((user) => user.email.toLowerCase() === String(row.class_teacher_email ?? '').trim().toLowerCase())
        batch.set(doc(db, 'classes', id), { schoolId: 'oakridge', code, name: `Grade ${code}`, grade: value('grade'), section: value('section'), room: value('room') || 'TBD', leadTeacherId: teacher?.id ?? '', teacherIds: teacher ? [teacher.id] : [], importBatch: true })
        count += 1
      } else if (type === 'students') {
        const room = school.classes.find((item) => item.code === value('class_code'))
        batch.set(doc(db, 'students', value('student_id')), { schoolId: 'oakridge', studentCode: value('student_id'), fullName: value('full_name'), classId: room?.id ?? '', rollNo: Number(value('roll_no') || 0), parentUids: [], userId: null, importBatch: true })
        count += 1
      }
    }
    if (type === 'classes' || type === 'students') await batch.commit()
    if (type === 'teachers' || type === 'parents') {
      for (const row of valid) {
        const value = (field: string) => String(row[map[field] || field] ?? '').trim()
        const email = value(type === 'teachers' ? 'teacher_email' : 'parent_email')
        let id = `import_${email.replace(/[^a-z0-9]+/gi, '_')}`
        if (createLogins) {
          try {
            const secondary = initializeApp(getApp().options, `import-${Date.now()}-${count}`)
            const secondaryAuth = getAuth(secondary)
            if (import.meta.env.VITE_USE_EMULATORS === 'true') connectAuthEmulator(secondaryAuth, 'http://127.0.0.1:9099', { disableWarnings: true })
            const cred = await createUserWithEmailAndPassword(secondaryAuth, email, 'OakridgeDemo!26')
            id = cred.user.uid
          } catch { /* keep the placeholder id when the login already exists */ }
        }
        const codes = String(row.class_codes ?? '').split(';').map((item) => item.trim()).filter(Boolean)
        const classIds = codes.map((code) => school.classes.find((room) => room.code === code)?.id).filter((item): item is string => Boolean(item))
        const childCodes = value('student_ids').split(';').map((item) => item.trim()).filter(Boolean)
        const children = childCodes.map((code) => school.students.find((student) => student.studentCode === code || student.id === code)).filter((item): item is NonNullable<typeof item> => Boolean(item))
        await setDoc(doc(db, 'users', id), {
          email, displayName: value('full_name'), role: type === 'teachers' ? 'teacher' : 'parent', initials: 'IM', color: '#2563EB', schoolId: 'oakridge', active: true,
          classIds, childIds: children.map((student) => student.id), childClassIds: [...new Set(children.map((student) => student.classId))], studentId: null, phone: null,
        })
        if (type === 'parents') {
          for (const student of children) await updateDoc(doc(db, 'students', student.id), { parentUids: [...new Set([...student.parentUids, id])] })
        }
        if (type === 'teachers') {
          for (const roomId of classIds) {
            const room = school.classes.find((item) => item.id === roomId)
            if (room) await updateDoc(doc(db, 'classes', room.id), { leadTeacherId: id, teacherIds: [...new Set([...room.teacherIds, id])] })
          }
        }
        count += 1
      }
    }
    await audit(uid, 'bulk_import', `${type}: ${count} rows. ${SIMULATED}`)
    setProgress(100)
    toast(`${count} ${type} rows imported.`)
    school.refresh()
    setStep(3)
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Import wizard</h1>
      <div className="flex flex-wrap items-center gap-2">
        <ol className="flex flex-wrap gap-2 text-sm font-semibold">{['Choose', 'Upload', 'Validate', 'Done'].map((label, index) => <li key={label} className={`rounded-full px-3 py-1 ${step === index ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-2)]'}`}>{index + 1}. {label}</li>)}</ol>
        {step > 0 ? <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 text-sm font-semibold" onClick={() => { setFileError(''); setStep(step - 1) }}>Back</button> : null}
      </div>
      {fileError ? <p className="rounded-xl bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger)]" role="alert">{fileError}</p> : null}
      {step === 0 ? (
        <Card>
          <div className="flex flex-wrap gap-2">{TEMPLATES.map((item) => <button key={item} type="button" className={`min-h-11 rounded-full px-3 font-semibold capitalize ${type === item ? 'bg-[var(--primary)] text-white' : 'border border-[var(--border)]'}`} onClick={() => setType(item)}>{item}</button>)}</div>
          <div className="mt-3 flex gap-2">
            <a className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 py-2 font-semibold no-underline" href={`/templates/${type}.csv`} download>Download CSV template</a>
            <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 font-semibold" onClick={() => download('xlsx')}>Download Excel template</button>
            <button type="button" className="min-h-11 rounded-[10px] bg-[var(--primary)] px-3 font-semibold text-white" onClick={() => setStep(1)}>Continue</button>
          </div>
        </Card>
      ) : null}
      {step === 1 ? (
        <Card>
          <label className="grid min-h-40 place-items-center rounded-2xl border-2 border-dashed border-[var(--border)] p-6 text-center">
            Drop an .xlsx or .csv here, or browse
            <input className="mt-3" type="file" accept=".xlsx,.xls,.csv" aria-label="Upload spreadsheet" onChange={(event) => { const file = event.target.files?.[0]; if (file) ingest(file) }} />
          </label>
          <button type="button" className="mt-3 text-sm font-semibold text-[var(--primary)]" onClick={() => fetch('/templates/students-with-errors.csv').then((response) => response.arrayBuffer()).then((buffer) => {
            const file = new File([buffer], 'students-with-errors.csv')
            setType('students'); ingest(file)
          })}>Load the sample file that contains errors</button>
        </Card>
      ) : null}
      {step === 2 ? (
        <Card>
          <p className="font-semibold">{preview.filter((row) => row.valid).length} valid, {preview.filter((row) => !row.valid).length} errors</p>
          <ul className="mt-1 text-sm text-[var(--danger)]">{preview.flatMap((row) => Object.entries(row.errors).map(([field, message]) => <li key={`${row.index}-${field}`}>{field}: {message}</li>))}</ul>
          <div className="mt-2 flex flex-wrap gap-2">{REQUIRED[type].map((field) => (
            <label key={field} className="text-xs">{field}
              <select className="block min-h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)]" value={map[field] ?? ''} onChange={(event) => setMap({ ...map, [field]: event.target.value })}>
                <option value="">Unmapped</option>
                {headers.map((header) => <option key={header}>{header}</option>)}
              </select>
            </label>
          ))}</div>
          <div className="mt-3 max-h-80 min-w-0 overflow-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <tbody>
                {rows.slice(0, 12).map((row, index) => (
                  <tr key={index}>{REQUIRED[type].map((field) => {
                    const error = preview[index]?.errors[field]
                    return <td key={field} className={`border border-[var(--border)] px-2 py-1 ${error ? 'bg-[var(--danger-bg)] text-[var(--danger)]' : ''}`} title={error}>{String(row[map[field] || field] ?? '') || '—'}</td>
                  })}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={createLogins} onChange={(event) => setCreateLogins(event.target.checked)} /> Create demo logins (password OakridgeDemo!26)</label>
          <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white" onClick={() => void commit()}>Import valid rows</button>
          {progress ? <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--primary)]" style={{ width: `${progress}%` }} /></div> : null}
        </Card>
      ) : null}
      {step === 3 ? <Card><h2 className="text-xl font-semibold">Import finished</h2><p className="text-sm text-[var(--muted)]">An audit log entry was written. Delivery of any alerts remains simulated.</p></Card> : null}
    </div>
  )
}
