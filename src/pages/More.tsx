import { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { acknowledge, audit, createAnnouncement, createKudos, createMeeting, createNote, markRead, notifyMany, respondMeeting } from '../lib/actions'
import { db } from '../lib/firebase'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import { SIMULATED } from '../lib/types'
import { resetDemoData } from '../seed/reset'
import { Badge, Card, Field, Modal, inputClass, statusTone, useToast } from '../components/ui'
import { doc, setDoc, writeBatch } from 'firebase/firestore'
import { initializeApp, getApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth'

export function Circulars() {
  const school = useSchool()
  const { profile, uid } = useSession()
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
            {(profile?.role === 'principal' || profile?.role === 'admin') ? <p className="mt-2 text-sm text-[var(--muted)]">{signed} / {parents} guardians acknowledged</p> : null}
            <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--teal)]" style={{ width: `${Math.min(100, (signed / parents) * 100)}%` }} /></div>
            {profile?.role === 'parent' && item.requiresAck && !mine?.signedAt ? <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white" onClick={() => setOpen(item.id)}>Acknowledge & sign</button> : null}
          </Card>
        )
      })}
      {open ? (
        <Modal title="Acknowledge this circular" onClose={() => setOpen(null)}>
          <p className="text-sm text-[var(--muted)]">Typing your name stores a diary receipt. It is not a legal e-sign service, and no email is sent.</p>
          <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /> I have read this notice and I am the linked guardian.</label>
          <canvas id="sign-pad" width={320} height={80} className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]" />
          <Field label="Type your full name"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
          <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white disabled:opacity-50" disabled={!checked || name.trim().length < 3} onClick={() => {
            if (!uid) return
            void acknowledge({ announcementId: open, uid, studentId: profile?.childIds[0] ?? null, signature: name.trim() }).then(() => { setOpen(null); school.refresh() })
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
        void createAnnouncement({
          scope: profile?.role === 'teacher' ? 'class' : 'school',
          classId: profile?.role === 'teacher' ? profile.classIds[0] : null,
          title, body, requiresAck: profile?.role === 'principal' && requiresAck, authorId: uid,
        }).then(() => { toast('Circular published. No email was sent.'); setTitle(''); setBody(''); school.refresh() })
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
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Meetings</h1>
      {school.meetings.map((meeting) => (
        <Card key={meeting.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">{meeting.title}</h2>
              <p className="text-sm text-[var(--muted)]">{meeting.location} · {meeting.agenda}</p>
            </div>
            <Badge tone={statusTone(meeting.response)}>{meeting.response}</Badge>
          </div>
          {profile?.role === 'parent' && meeting.response === 'pending' ? (
            <div className="mt-3 flex gap-2">
              <button type="button" className="min-h-11 rounded-[10px] bg-[var(--primary)] px-3 font-semibold text-white" onClick={() => void respondMeeting(meeting.id, 'accepted').then(() => { toast('Accepted. No email was sent.'); school.refresh() })}>Accept</button>
              <button type="button" className="min-h-11 rounded-[10px] bg-[var(--danger)] px-3 font-semibold text-white" onClick={() => void respondMeeting(meeting.id, 'declined').then(() => { toast('Declined. No email was sent.'); school.refresh() })}>Decline</button>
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
            const start = new Date(Date.now() + 3 * 86400000).toISOString()
            void createMeeting({
              classId: student.classId, title, studentId, parentId, teacherId: profile.role === 'teacher' ? uid : student.classId === 'class_5b' ? 'uid_tahira' : 'uid_omar', scheduledBy: uid,
              startsAt: start, endsAt: start, location: 'Room 104', agenda: 'A short check-in.',
            }).then(() => notifyMany([{ uid: parentId, priority: 'action', title: `Meeting: ${title}`, body: 'Accept or decline in Meetings.', href: '/meetings' }])).then(() => { toast('Invitation stored. No email was sent.'); school.refresh() })
          }}>
            <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" />
            <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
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
  const [studentId, setStudentId] = useState(school.students[0]?.id ?? 'stu_saad')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState<'Helpful' | 'Creative' | 'Leadership' | 'Kindness'>('Helpful')
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Notes & kudos</h1>
      <div className="flex flex-wrap gap-2">{school.kudos.map((star) => <Badge key={star.id} tone="warn">★ {star.category}</Badge>)}</div>
      {school.notes.map((note) => <Card key={note.id}><p className="text-xs font-bold uppercase text-[var(--violet)]">{note.subject}</p><p>{note.body}</p></Card>)}
      {profile?.role === 'teacher' ? (
        <Card>
          <h2 className="font-semibold">Add a note or a star</h2>
          <form className="mt-2 grid gap-2" onSubmit={(event) => {
            event.preventDefault()
            const student = school.students.find((item) => item.id === studentId)
            if (!student || !uid || body.trim().length < 10) return
            void createNote({ studentId, classId: student.classId, teacherId: uid, subject: 'General', body }).then(() => { toast('Note saved.'); setBody(''); school.refresh() })
          }}>
            <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)} aria-label="Student">{school.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}</select>
            <textarea className={inputClass} value={body} onChange={(event) => setBody(event.target.value)} aria-label="Note" />
            <button className="min-h-11 rounded-[10px] border border-[var(--border)] font-semibold" type="submit">Save note</button>
          </form>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault()
            const student = school.students.find((item) => item.id === studentId)
            if (!student || !uid) return
            void createKudos({ studentId, classId: student.classId, teacherId: uid, category, note: 'A positive moment today.' }).then(() => { toast('Star given. Positive only.'); school.refresh() })
          }}>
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

export function AdminPage() {
  const school = useSchool()
  const { uid } = useSession()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const people = school.users.filter((user) => user.displayName.toLowerCase().includes(q.toLowerCase()) || user.email.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">People & links</h1>
      <input className={inputClass} placeholder="Search people" value={q} onChange={(event) => setQ(event.target.value)} aria-label="Search people" />
      <div className="grid gap-2">
        {people.slice(0, 20).map((user) => (
          <Card key={user.id}><div className="flex flex-wrap items-center justify-between gap-2"><div><strong>{user.displayName}</strong><p className="text-xs text-[var(--muted)]">{user.email} · {user.role}</p>{user.childIds.length ? <p className="text-xs">Children: {user.childIds.join(', ')}</p> : null}</div><Badge tone={user.active ? 'ok' : 'warn'}>{user.active ? 'Active' : 'Inactive'}</Badge></div></Card>
        ))}
      </div>
      <Card>
        <h2 className="font-semibold text-[var(--danger)]">Reset demo data</h2>
        <p className="text-sm text-[var(--muted)]">Restores the fictional Oakridge roster. Auth logins stay. No email is sent.</p>
        <button type="button" className="mt-2 min-h-11 rounded-[10px] bg-[var(--danger)] px-4 font-semibold text-white disabled:opacity-60" disabled={busy} onClick={() => {
          if (!uid) return
          setBusy(true)
          void resetDemoData(db, uid).then((count) => toast(`Demo data reset (${count} writes).`)).catch((reason: unknown) => toast(reason instanceof Error ? reason.message : 'Reset failed.')).finally(() => { setBusy(false); school.refresh() })
        }}>{busy ? 'Resetting…' : 'Reset demo data'}</button>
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
    if (file.size > 5 * 1024 * 1024) { toast('Files must be 5 MB or smaller.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      const book = XLSX.read(reader.result, { type: 'array' })
      const sheet = book.Sheets[book.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '', raw: false })
      const keys = Object.keys(json[0] ?? {})
      setHeaders(keys)
      setRows(json)
      const next: Record<string, string> = {}
      for (const required of REQUIRED[type]) {
        next[required] = keys.find((key) => key.toLowerCase().replace(/\s+/g, '_') === required) ?? ''
      }
      setMap(next)
      setStep(2)
    }
    reader.readAsArrayBuffer(file)
  }

  const preview = useMemo(() => rows.map((row, index) => {
    const errors: Record<string, string> = {}
    for (const field of REQUIRED[type]) {
      const value = String(row[map[field] || field] ?? '').trim()
      if (!value) errors[field] = 'Required'
      if (field.includes('email') && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field] = 'Invalid email'
      if (field === 'date' && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors[field] = 'Use YYYY-MM-DD'
      if (field === 'status' && value && !['P', 'A', 'L', 'E'].includes(value.toUpperCase())) errors[field] = 'Use P, A, L, or E'
      if (field === 'class_code' && value && !school.classes.some((room) => room.code === value) && type !== 'classes') errors[field] = 'Unknown class'
      if (field === 'student_id' && type === 'attendance' && value && !school.students.some((student) => student.id === value || student.studentCode === value)) errors[field] = 'Unknown student'
    }
    return { index, errors, valid: Object.keys(errors).length === 0 }
  }), [rows, map, type, school.classes, school.students])

  async function commit() {
    if (!uid) return
    const valid = rows.filter((_, index) => preview[index]?.valid)
    setProgress(8)
    const batch = writeBatch(db)
    let count = 0
    for (const row of valid) {
      const value = (field: string) => String(row[map[field] || field] ?? '').trim()
      if (type === 'classes') {
        const id = `class_${value('class_code').toLowerCase().replace(/[^a-z0-9]+/g, '')}`
        batch.set(doc(db, 'classes', id), { schoolId: 'oakridge', code: value('class_code'), name: `Grade ${value('class_code')}`, grade: value('grade'), section: value('section'), room: value('room') || 'TBD', leadTeacherId: 'uid_imran', teacherIds: ['uid_imran'], importBatch: true })
      } else if (type === 'students') {
        batch.set(doc(db, 'students', value('student_id')), { schoolId: 'oakridge', studentCode: value('student_id'), fullName: value('full_name'), classId: school.classes.find((room) => room.code === value('class_code'))?.id ?? '', rollNo: Number(value('roll_no') || 0), parentUids: [], userId: null, importBatch: true })
      } else if (type === 'attendance') {
        const student = school.students.find((item) => item.id === value('student_id') || item.studentCode === value('student_id'))
        if (!student) continue
        const status = { P: 'present', A: 'absent', L: 'late', E: 'excused' }[value('status').toUpperCase()] ?? 'present'
        const id = `${value('date')}_${student.classId}`
        batch.set(doc(db, 'attendance', id), { schoolId: 'oakridge', classId: student.classId, date: value('date'), marks: { [student.id]: { status, note: value('note') } }, recordedBy: uid, importBatch: true }, { merge: true })
      }
      count += 1
    }
    if (type === 'classes' || type === 'students' || type === 'attendance') await batch.commit()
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
          } catch { /* keep placeholder id if the login already exists */ }
        }
        await setDoc(doc(db, 'users', id), {
          email, displayName: value('full_name'), role: type === 'teachers' ? 'teacher' : 'parent', initials: 'IM', color: '#2563EB', schoolId: 'oakridge', active: true,
          classIds: [], childIds: type === 'parents' ? value('student_ids').split(';').map((item) => item.trim()).filter(Boolean) : [], childClassIds: [], studentId: null, phone: null,
        })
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
      <ol className="flex flex-wrap gap-2 text-sm font-semibold">{['Choose', 'Upload', 'Validate', 'Done'].map((label, index) => <li key={label} className={`rounded-full px-3 py-1 ${step === index ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-2)]'}`}>{index + 1}. {label}</li>)}</ol>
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
