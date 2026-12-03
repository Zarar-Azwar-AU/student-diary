import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { acknowledge, audit, createAnnouncement, createKudos, createMeeting, createNote, markRead, notifyMany, respondMeeting } from '../lib/actions'
import { withTimeout, writeError } from '../lib/write'
import { when } from '../lib/format'
import { db } from '../lib/firebase'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import { SIMULATED } from '../lib/types'
import { clearDiaryCache } from '../lib/snapshot'
import { resetDemoData } from '../seed/reset'
import { Badge, Card, Field, Modal, inputClass, statusTone, useToast } from '../components/ui'
import { arrayUnion, collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore'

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
  const [signError, setSignError] = useState('')
  const [signing, setSigning] = useState(false)
  const visible = school.announcements.filter((item) => item.scope === 'school' || profile?.classIds.includes(item.classId ?? '') || profile?.childClassIds.includes(item.classId ?? '') || profile?.role === 'principal' || profile?.role === 'admin')
  const parents = Math.max(1, school.users.filter((user) => user.role === 'parent').length || school.reads.filter((read) => read.announcementId === 'ann_trip').length + 1)
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Circulars</h1>
      {(profile?.role === 'principal' || profile?.role === 'teacher') ? <AnnouncementForm /> : null}
      {visible.map((item) => {
        const mine = school.reads.find((read) => read.announcementId === item.id && read.uid === uid)
        const signed = item.signedCount ?? school.reads.filter((read) => read.announcementId === item.id && read.signedAt).length
        const audience = item.audienceCount || parents
        return (
          <Card key={item.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{item.title}</h2>
                <p className="mt-1 text-sm">{item.body}</p>
              </div>
              {item.requiresAck ? <Badge tone={mine?.signedAt ? 'ok' : 'warn'}>{mine?.signedAt ? 'Signed' : 'Action needed'}</Badge> : <Badge>FYI</Badge>}
            </div>
            {(profile?.role === 'principal' || profile?.role === 'admin') ? <p className="mt-2 text-sm text-[var(--muted)]">{signed} / {audience} guardians acknowledged · {item.createdAt.slice(0, 10)}</p> : <p className="mt-2 text-xs text-[var(--muted)]">{item.createdAt.slice(0, 10)}</p>}
            {(profile?.role === 'principal' || profile?.role === 'admin') ? <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--teal)]" style={{ width: `${Math.min(100, (signed / audience) * 100)}%` }} /></div> : null}
            {profile?.role === 'parent' && item.requiresAck && !mine?.signedAt ? <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white" onClick={() => setOpen(item.id)}>Acknowledge & sign</button> : null}
          </Card>
        )
      })}
      {open ? (
        <Modal title="Acknowledge this circular" onClose={() => setOpen(null)}>
          <p className="text-sm text-[var(--muted)]">Typing your name stores a diary receipt. It is not a legal e-sign service, and no email is sent.</p>
          <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /> I have read this notice and I am the linked guardian.</label>
          <SignPad />
          <Field label="Type your full name"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
          {signError ? <p className="mt-2 text-sm text-[var(--danger)]" role="alert">{signError}</p> : null}
          <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white disabled:opacity-50" disabled={!checked || name.trim().length < 3 || signing} onClick={() => {
            if (!uid || !open) return
            setSignError('')
            setSigning(true)
            void withTimeout(acknowledge({ announcementId: open, uid, studentId: profile?.childIds[0] ?? null, signature: name.trim() })).then(() => { toast('Signed. The receipt is stored in the diary.'); setOpen(null); school.refresh() }).catch((reason: unknown) => setSignError(writeError(reason))).finally(() => setSigning(false))
          }}>{signing ? 'Saving…' : 'Confirm signature'}</button>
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
  const [error, setError] = useState('')
  const [posting, setPosting] = useState(false)
  return (
    <Card>
      <h2 className="font-semibold">Publish</h2>
      <form className="mt-2 grid gap-2" onSubmit={(event) => {
        event.preventDefault()
        if (!uid) return
        if (title.trim().length < 3) { setError('Use a title of at least 3 characters.'); return }
        if (body.trim().length < 10) { setError('Write a notice of at least 10 characters.'); return }
        const scope = profile?.role === 'teacher' ? 'class' : 'school'
        const classId = profile?.role === 'teacher' ? profile.classIds[0] : null
        setError('')
        setPosting(true)
        void withTimeout((async () => {
          const loaded = scope === 'school'
            ? school.users.filter((user) => user.role === 'parent').map((user) => user.id)
            : [...new Set(school.students.filter((student) => student.classId === classId).flatMap((student) => student.parentUids.filter(Boolean)))]
          let parentIds = loaded
          if (parentIds.length === 0 && scope === 'school') {
            const snap = await getDocs(query(collection(db, 'users'), where('schoolId', '==', 'oakridge'), orderBy('displayName'), limit(200)))
            parentIds = snap.docs.filter((row) => row.data().role === 'parent').map((row) => row.id)
          }
          if (parentIds.length === 0 && scope === 'class' && classId) {
            const snap = await getDocs(query(collection(db, 'students'), where('classId', '==', classId), limit(40)))
            parentIds = [...new Set(snap.docs.flatMap((row) => ((row.data().parentUids as string[] | undefined) ?? []).filter(Boolean)))]
          }
          if (parentIds.length === 0) throw new Error('No guardians were found for this circular.')
          const published = title.trim()
          const announcementId = await createAnnouncement({
            scope, classId, title: published, body: body.trim(), requiresAck: profile?.role === 'principal' && requiresAck, authorId: uid, audienceCount: parentIds.length,
          })
          await notifyMany(parentIds.map((parentUid) => ({
            uid: parentUid, classId, kind: 'circular' as const, priority: requiresAck ? 'action' : 'fyi', title: `Circular: ${published}`, body: 'A new circular is in the diary.', href: '/circulars',
          })))
          await audit(uid, 'circular.publish', published, { classId: scope === 'class' ? classId : null, announcementId })
        })()).then(() => { toast('Circular published. No email was sent.'); setTitle(''); setBody(''); school.refresh() }).catch((reason: unknown) => setError(writeError(reason))).finally(() => setPosting(false))
      }}>
        <input className={inputClass} placeholder="Title" value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" />
        <textarea className={inputClass} placeholder="Notice" value={body} onChange={(event) => setBody(event.target.value)} aria-label="Notice" />
        {profile?.role === 'principal' ? <label className="text-sm"><input type="checkbox" checked={requiresAck} onChange={(event) => setRequiresAck(event.target.checked)} /> Ask guardians to acknowledge</label> : null}
        {error ? <p className="text-sm text-[var(--danger)]" role="alert">{error}</p> : null}
        <button className="min-h-11 rounded-[10px] bg-[var(--fill)] font-semibold text-white disabled:opacity-60" type="submit" disabled={posting}>{posting ? 'Publishing…' : 'Publish'}</button>
      </form>
    </Card>
  )
}

export function Meetings() {
  const school = useSchool()
  const { profile, uid } = useSession()
  const toast = useToast()
  const [title, setTitle] = useState('Parent check-in')
  const [studentId, setStudentId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('15:00')
  const [location, setLocation] = useState('Room 104')
  const [teacherId, setTeacherId] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [replying, setReplying] = useState('')
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Meetings</h1>
      {(school.loading || school.refreshing) && school.meetings.length === 0 ? <div className="h-24 animate-pulse rounded-2xl bg-[var(--surface-2)]" aria-hidden="true" /> : null}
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
              <button type="button" className="min-h-11 rounded-[10px] bg-[var(--fill)] px-3 font-semibold text-white disabled:opacity-60" disabled={replying === meeting.id} onClick={() => { setReplying(meeting.id); void withTimeout(respondMeeting(meeting.id, 'accepted', meeting.scheduledBy)).then(() => { toast('Accepted. No email was sent.'); school.refresh() }).catch((reason: unknown) => toast(writeError(reason))).finally(() => setReplying('')) }}>Accept</button>
              <button type="button" className="min-h-11 rounded-[10px] bg-[var(--danger-fill)] px-3 font-semibold text-white disabled:opacity-60" disabled={replying === meeting.id} onClick={() => { setReplying(meeting.id); void withTimeout(respondMeeting(meeting.id, 'declined', meeting.scheduledBy)).then(() => { toast('Declined. No email was sent.'); school.refresh() }).catch((reason: unknown) => toast(writeError(reason))).finally(() => setReplying('')) }}>Decline</button>
            </div>
          ) : null}
        </Card>
      ))}
      {(profile?.role === 'principal' || profile?.role === 'teacher') ? (
        <Card>
          <h2 className="font-semibold">Schedule</h2>
          <form className="mt-2 grid gap-2" onSubmit={(event) => {
            event.preventDefault()
            if (!uid) return
            if (school.loading && school.students.length === 0) { setError('The class list is still loading.'); return }
            const chosenId = studentId || school.students[0]?.id || ''
            const listed = school.students.find((item) => item.id === chosenId)
            if (!listed && !chosenId) { setError('Choose a student.'); return }
            setError('')
            setSending(true)
            void withTimeout((async () => {
              let student = listed
              if (!student?.parentUids.some(Boolean) && chosenId) {
                const snap = await getDoc(doc(db, 'students', chosenId))
                if (snap.exists()) student = { ...(snap.data() as NonNullable<typeof listed>), id: snap.id }
              }
              if (!student) throw new Error('Choose a student.')
              const parentId = (student.parentUids ?? []).find((id) => Boolean(id))
              if (!parentId) throw new Error('That student has no guardian yet, so the invitation cannot be sent.')
              const room = school.classes.find((item) => item.id === student.classId)
              const teacher = teacherId || (profile.role === 'teacher' ? uid : room?.leadTeacherId ?? '')
              if (!date || !time || !location || !teacher) throw new Error('Add a date, time, place, and teacher.')
              if (title.trim().length < 3) throw new Error('Use a title of at least 3 characters.')
              const start = new Date(`${date}T${time}:00`).toISOString()
              await createMeeting({
                classId: student.classId, title: title.trim(), studentId: student.id, parentId, teacherId: teacher, scheduledBy: uid,
                startsAt: start, endsAt: start, location, agenda: 'A short check-in.',
              })
              await notifyMany([{ uid: parentId, classId: student.classId, kind: 'meeting', priority: 'action', title: `Meeting: ${title.trim()}`, body: 'Accept or decline in Meetings.', href: '/meetings' }])
              await audit(uid, 'meeting.schedule', title.trim(), { classId: student.classId, studentId: student.id })
            })()).then(() => { toast('Invitation stored. No email was sent.'); school.refresh() }).catch((reason: unknown) => setError(writeError(reason))).finally(() => setSending(false))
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
            {error ? <p className="text-sm text-[var(--danger)]" role="alert">{error}</p> : null}
            <button className="min-h-11 rounded-[10px] bg-[var(--fill)] font-semibold text-white disabled:opacity-60" type="submit" disabled={sending || (school.loading && school.students.length === 0)}>{sending ? 'Sending…' : 'Send invitation'}</button>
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
  const [noteError, setNoteError] = useState('')
  const [savingNote, setSavingNote] = useState(false)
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
            const student = school.students.find((item) => item.id === studentId) ?? school.students[0]
            if (!uid) return
            if (!student) { setNoteError('Choose a student.'); return }
            if (body.trim().length < 10) { setNoteError('Write a note of at least 10 characters.'); return }
            setNoteError('')
            setSavingNote(true)
            void withTimeout(createNote({ studentId: student.id, classId: student.classId, teacherId: uid, subject: 'General', body: body.trim() }).then(() => audit(uid, 'note.save', student.fullName, { classId: student.classId, studentId: student.id }))).then(() => { toast('Note saved.'); setBody(''); school.refresh() }).catch((reason: unknown) => setNoteError(writeError(reason))).finally(() => setSavingNote(false))
          }}>
            <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
            <textarea className={inputClass} value={body} onChange={(event) => setBody(event.target.value)} aria-label="Note" />
            {noteError ? <p className="text-sm text-[var(--danger)]" role="alert">{noteError}</p> : null}
            <button className="min-h-11 rounded-[10px] border border-[var(--border)] font-semibold disabled:opacity-60" type="submit" disabled={savingNote}>{savingNote ? 'Saving…' : 'Save note'}</button>
          </form>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault()
            const student = school.students.find((item) => item.id === starStudentId)
            if (!student || !uid) return
            void withTimeout(createKudos({ studentId: starStudentId, classId: student.classId, teacherId: uid, category, note: 'A positive moment today.' }).then(() => audit(uid, 'kudos.save', student.fullName, { classId: student.classId, studentId: student.id }))).then(() => { toast('Star given. Positive only.'); school.refresh() }).catch((reason: unknown) => toast(writeError(reason)))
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
  const fail = (reason: unknown) => toast(writeError(reason))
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
              <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 text-sm font-semibold" onClick={() => void withTimeout(updateDoc(doc(db, 'users', user.id), { active: !user.active })).then(() => { toast(user.active ? 'Account deactivated.' : 'Account active.'); school.refresh() }).catch(fail)}>{user.active ? 'Deactivate' : 'Activate'}</button>
            </div>
          </Card>
        ))}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <button type="button" className="min-h-11 rounded-[10px] border px-3" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button>
        <span>{page + 1} / {Math.max(1, Math.ceil(people.length / pageSize))}</span>
        <button type="button" className="min-h-11 rounded-[10px] border px-3" disabled={(page + 1) * pageSize >= people.length && !school.hasMoreUsers} onClick={() => {
          if ((page + 1) * pageSize >= school.users.length && school.hasMoreUsers) void school.loadMoreUsers()
          setPage((value) => value + 1)
        }}>Next</button>
      </div>
      <Card>
        <h2 className="font-semibold">Link a guardian</h2>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          <select className={inputClass} value={parentId} onChange={(event) => setParentId(event.target.value)} aria-label="Guardian">{school.users.filter((user) => user.role === 'parent').map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}</select>
          <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student to link">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--fill)] font-semibold text-white disabled:opacity-60" disabled={!parentId || !studentId} onClick={() => {
            const parent = school.users.find((user) => user.id === parentId)
            const student = school.students.find((item) => item.id === studentId)
            if (!parent || !student || !uid) return
            void withTimeout(updateDoc(doc(db, 'users', parent.id), { childIds: arrayUnion(student.id), childClassIds: arrayUnion(student.classId) })
              .then(() => updateDoc(doc(db, 'students', student.id), { parentUids: arrayUnion(parent.id) }))
              .then(() => audit(uid, 'guardian.link', `Linked ${parent.displayName} to ${student.fullName}`, { studentId: student.id, parentUid: parent.id })))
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
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--fill)] font-semibold text-white disabled:opacity-60" disabled={!teacherId || !classId} onClick={() => {
            const teacher = school.users.find((user) => user.id === teacherId)
            const room = school.classes.find((item) => item.id === classId)
            if (!teacher || !room || !uid) return
            const classUpdate: { teacherIds: ReturnType<typeof arrayUnion>; leadTeacherId?: string } = { teacherIds: arrayUnion(teacher.id) }
            if (asLead) classUpdate.leadTeacherId = teacher.id
            void withTimeout(updateDoc(doc(db, 'users', teacher.id), { classIds: arrayUnion(room.id) })
              .then(() => updateDoc(doc(db, 'classes', room.id), classUpdate))
              .then(() => audit(uid, 'teacher.assign', `Assigned ${teacher.displayName} to ${room.name}`, { classId: room.id, teacherUid: teacher.id })))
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
            void withTimeout(setDoc(doc(db, 'schools', 'oakridge'), { name: 'Oakridge Academy', academicYear: year, term, city: 'Lahore' }, { merge: true })
              .then(() => audit(uid, 'school.settings', 'Updated the school year.')))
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
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--danger-fill)] px-4 font-semibold text-white disabled:opacity-60" disabled={busy} onClick={() => {
            if (!confirm) { setConfirm(true); return }
            if (!uid) return
            setBusy(true)
            void resetDemoData(db, uid).then((count) => { clearDiaryCache(); toast(`Demo data reset (${count} writes).`) }).catch((reason: unknown) => toast(reason instanceof Error ? reason.message : 'Reset failed.')).finally(() => { setBusy(false); setConfirm(false); school.refresh() })
          }}>{busy ? 'Resetting…' : confirm ? 'Yes, reset the diary' : 'Reset demo data'}</button>
          {confirm && !busy ? <button type="button" className="min-h-11 rounded-[10px] border px-4 font-semibold" onClick={() => setConfirm(false)}>Cancel</button> : null}
        </div>
      </Card>
    </div>
  )
}

