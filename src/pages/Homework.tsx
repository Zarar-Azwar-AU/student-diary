import confetti from 'canvas-confetti'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Badge, Card, Field, inputClass, statusTone, useToast } from '../components/ui'
import { completeHomework, createHomework, sendMessage } from '../lib/actions'
import { db } from '../lib/firebase'
import { dueChip, subjectColor, when } from '../lib/format'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'

export function HomeworkList() {
  const school = useSchool()
  const { profile } = useSession()
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Homework</h1>
      {profile?.role === 'teacher' ? <Composer /> : null}
      <div className="grid gap-3">
        {school.homework.map((item) => {
          const mine = school.submissions.find((row) => row.homeworkId === item.id && row.studentId === profile?.studentId)
          const chip = dueChip(item.dueAt)
          return (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: subjectColor[item.subject] ?? '#2563EB' }}>{item.subject}</span>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  <p className="text-sm text-[var(--muted)]">{item.instructions.slice(0, 140)}{item.instructions.length > 140 ? '…' : ''}</p>
                </div>
                <Badge tone={mine?.state === 'complete' ? 'ok' : chip.tone}>{mine?.state === 'complete' ? 'Done' : chip.text}</Badge>
              </div>
              <Link to={`/homework/${item.id}`} className="mt-2 inline-block font-semibold">Open</Link>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function Composer() {
  const school = useSchool()
  const { uid, profile } = useSession()
  const toast = useToast()
  const [form, setForm] = useState({ subject: 'Mathematics', title: '', instructions: '', dueAt: '', classId: profile?.classIds[0] ?? '' })
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  return (
    <Card>
      <h2 className="font-semibold">Post homework</h2>
      <form className="mt-3 grid gap-3" onSubmit={(event) => {
        event.preventDefault()
        if (form.title.trim().length < 3 || form.instructions.trim().length < 10 || !form.dueAt) { setError('Add a title, instructions, and a due time.'); return }
        const students = school.students.filter((student) => student.classId === form.classId).map((student) => student.id)
        void createHomework({ ...form, teacherId: uid ?? '', dueAt: new Date(form.dueAt).toISOString(), studentIds: students, file })
          .then(() => { toast('Homework posted. Families will see it in the diary. No email was sent.'); school.refresh(); setForm({ ...form, title: '', instructions: '' }) })
          .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not post.'))
      }}>
        <Field label="Class"><select className={inputClass} value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })}>{school.classes.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></Field>
        <Field label="Subject"><select className={inputClass} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })}>{Object.keys(subjectColor).map((subject) => <option key={subject}>{subject}</option>)}</select></Field>
        <Field label="Title"><input className={inputClass} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
        <Field label="Instructions"><textarea className={inputClass} value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} /></Field>
        <Field label="Due"><input type="datetime-local" className={inputClass} value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} /></Field>
        <Field label="Photo under 1 MB"><input type="file" accept="image/*" onChange={(event) => {
          const next = event.target.files?.[0] ?? null
          if (next && next.size >= 1024 * 1024) { setError('That image is 1 MB or larger.'); setFile(null); return }
          setError(''); setFile(next)
        }} /></Field>
        {error ? <p className="text-sm text-[var(--danger)]" role="alert">{error}</p> : null}
        <button type="submit" className="min-h-11 rounded-[10px] bg-[var(--primary)] font-semibold text-white">Post to the class diary</button>
      </form>
    </Card>
  )
}

export function HomeworkDetail() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const school = useSchool()
  const { profile, uid } = useSession()
  const toast = useToast()
  const item = school.homework.find((row) => row.id === id)
  const studentId = profile?.role === 'student' ? profile.studentId ?? '' : params.get('student') || (profile?.role === 'parent' ? profile.childIds[0] ?? '' : '')
  const [messages, setMessages] = useState<{ id: string; authorId: string; body: string; createdAt: string }[]>([])
  const [body, setBody] = useState('')
  useEffect(() => {
    if (!id || !studentId) return
    return onSnapshot(query(collection(db, 'homework', id, 'threads', studentId, 'messages'), orderBy('createdAt')), (snap) => {
      setMessages(snap.docs.map((row) => ({ id: row.id, ...(row.data() as { authorId: string; body: string; createdAt: string }) })))
    }, () => setMessages([]))
  }, [id, studentId])
  if (!item) return <p>That homework item is not in the loaded diary.</p>
  const mine = school.submissions.find((row) => row.homeworkId === id && row.studentId === (profile?.studentId ?? ''))
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <p className="text-sm"><Link to="/homework">Homework</Link> / {item.title}</p>
        <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: subjectColor[item.subject] ?? '#2563EB' }}>{item.subject}</span>
        <h1 className="text-3xl font-bold text-[var(--navy)]">{item.title}</h1>
        <Badge tone={dueChip(item.dueAt).tone}>{dueChip(item.dueAt).text}</Badge>
        <Card>
          <p>{item.instructions}</p>
          {item.imageDataUrl ? <img src={item.imageDataUrl} alt="Homework attachment" className="mt-3 max-h-64 rounded-xl" /> : <p className="mt-2 text-sm text-[var(--muted)]">No photo attached. Images must be under 1 MB and are stored in the diary, not Cloud Storage.</p>}
        </Card>
        {profile?.role === 'student' && mine?.state !== 'complete' ? (
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white" onClick={() => {
            if (!profile.studentId) return
            void completeHomework(id, profile.studentId).then(() => {
              if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) void confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } })
              toast('Marked complete. Nice work.')
              school.refresh()
            })
          }}>Mark complete</button>
        ) : null}
        {(profile?.role === 'teacher' || profile?.role === 'principal') ? (
          <Card>
            <h2 className="mb-2 font-semibold">Submissions</h2>
            {school.students.filter((student) => student.classId === item.classId).map((student) => {
              const sub = school.submissions.find((row) => row.homeworkId === id && row.studentId === student.id)
              return <div key={student.id} className="flex items-center justify-between gap-2 py-1 text-sm"><span>{student.fullName}</span><span className="flex items-center gap-2"><Badge tone={statusTone(sub?.state)}>{sub?.state ?? 'pending'}</Badge><Link to={`/homework/${id}?student=${student.id}`}>Thread</Link></span></div>
            })}
          </Card>
        ) : null}
      </div>
      <Card>
        <h2 className="font-semibold">Private Q&A</h2>
        <p className="text-xs text-[var(--muted)]">Visible only to this student, their teacher, and linked parents.</p>
        <div className="mt-3 space-y-2">
          {messages.map((message) => (
            <article key={message.id} className={`rounded-xl border p-3 ${message.authorId === item.teacherId ? 'border-l-4 border-l-[var(--teal)]' : 'border-[var(--border)]'}`}>
              <p className="text-xs font-bold">{message.authorId === item.teacherId ? 'Teacher' : 'Student'} · {when(message.createdAt)}</p>
              <p>{message.body}</p>
            </article>
          ))}
        </div>
        {profile?.role === 'student' || (profile?.role === 'teacher' && studentId) ? (
          <form className="mt-3 space-y-2" onSubmit={(event) => {
            event.preventDefault()
            if (body.trim().length < 2 || !uid) return
            void sendMessage(id, studentId, uid, body.trim()).then(() => { setBody(''); toast('Sent in the private thread. No email was sent.') })
          }}>
            <textarea className={inputClass} value={body} onChange={(event) => setBody(event.target.value)} aria-label="Message" />
            <button type="submit" className="min-h-11 rounded-[10px] bg-[var(--primary)] px-4 font-semibold text-white">Send</button>
          </form>
        ) : null}
      </Card>
    </div>
  )
}
