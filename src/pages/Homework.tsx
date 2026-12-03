import confetti from 'canvas-confetti'
import { collection, doc, getDoc, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Badge, Card, Field, inputClass, statusTone, useToast } from '../components/ui'
import { completeHomework, createHomework, flagSubmission, sendMessage } from '../lib/actions'
import { withTimeout, writeError } from '../lib/write'
import { db } from '../lib/firebase'
import { dueChip, subjectColor, when } from '../lib/format'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'

export function HomeworkList() {
  const school = useSchool()
  const { profile } = useSession()
  const [query, setQuery] = useState('')
  const [childId, setChildId] = useState(profile?.role === 'parent' ? profile.childIds[0] ?? '' : '')
  const focusId = profile?.role === 'student' ? profile.studentId ?? '' : profile?.role === 'parent' ? childId : ''
  const items = school.homework.filter((item) => {
    const haystack = `${item.title} ${item.subject}`.toLowerCase()
    if (query && !haystack.includes(query.toLowerCase())) return false
    if (profile?.role === 'parent' && childId && item.classId !== school.students.find((student) => student.id === childId)?.classId) return false
    return true
  })
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Homework</h1>
      <div className="flex flex-wrap gap-2">
        <input className="min-h-11 flex-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3" placeholder="Search title or subject" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search homework" />
        {profile?.role === 'parent' ? (
          <select className="min-h-11 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3" value={childId} onChange={(event) => setChildId(event.target.value)} aria-label="Child">
            {profile.childIds.map((id) => <option key={id} value={id}>{school.students.find((student) => student.id === id)?.fullName ?? id}</option>)}
          </select>
        ) : null}
      </div>
      {profile?.role === 'teacher' ? <Composer /> : null}
      {(school.loading || school.refreshing) && items.length === 0 ? (
        <div className="grid gap-3" aria-hidden="true">
          {[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-2)]" />)}
        </div>
      ) : null}
      <div className="grid gap-3">
        {items.map((item) => {
          const mine = school.submissions.find((row) => row.homeworkId === item.id && row.studentId === focusId)
          const chip = dueChip(item.dueAt)
          const child = school.students.find((student) => student.id === focusId)
          return (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: subjectColor[item.subject] ?? '#2563EB' }}>{item.subject}</span>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  {profile?.role === 'parent' && child ? <p className="text-sm font-semibold text-[var(--primary)]">{child.fullName}</p> : null}
                  <p className="text-sm text-[var(--muted)]">{item.instructions.slice(0, 140)}{item.instructions.length > 140 ? '…' : ''}</p>
                </div>
                <Badge tone={mine?.state === 'complete' ? 'ok' : chip.tone}>{mine?.state === 'complete' ? 'Done' : mine?.state === 'flagged' ? 'Follow up' : chip.text}</Badge>
              </div>
              <Link to={`/homework/${item.id}${focusId && profile?.role !== 'student' ? `?student=${focusId}` : ''}`} className="mt-2 inline-block font-semibold">Open</Link>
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
  const fileInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [posting, setPosting] = useState(false)
  return (
    <Card>
      <h2 className="font-semibold">Post homework</h2>
      <form className="mt-3 grid gap-3" onSubmit={(event) => {
        event.preventDefault()
        if (form.title.trim().length < 3 || form.instructions.trim().length < 10 || !form.dueAt) { setError('Add a title, instructions, and a due time.'); return }
        const roster = school.students.filter((student) => student.classId === form.classId)
        const students = roster.map((student) => student.id)
        setError('')
        setPosting(true)
        void withTimeout(createHomework({ ...form, teacherId: uid ?? '', dueAt: new Date(form.dueAt).toISOString(), studentIds: students, roster: roster.map((student) => ({ id: student.id, parentUids: student.parentUids })), file }))
          .then((id) => {
            const dueAt = new Date(form.dueAt).toISOString()
            school.insertHomework({
              id, schoolId: 'oakridge', classId: form.classId, teacherId: uid ?? '', subject: form.subject, title: form.title.trim(),
              instructions: form.instructions.trim(), dueAt, hasImage: Boolean(file), pendingCount: students.length, completeCount: 0, flaggedCount: 0, createdAt: new Date().toISOString(),
            }, students.map((studentId) => ({ homeworkId: id, studentId, state: 'pending' as const, completedAt: null, flagReason: null })))
            toast('Homework posted. Families will see it in the diary. No email was sent.')
            setForm({ ...form, title: '', instructions: '' })
            setFile(null)
            if (fileInput.current) fileInput.current.value = ''
          })
          .catch((reason: unknown) => setError(writeError(reason)))
          .finally(() => setPosting(false))
      }}>
        <Field label="Class"><select className={inputClass} value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })}>{school.classes.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></Field>
        <Field label="Subject"><select className={inputClass} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })}>{Object.keys(subjectColor).map((subject) => <option key={subject}>{subject}</option>)}</select></Field>
        <Field label="Title"><input className={inputClass} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
        <Field label="Instructions"><textarea className={inputClass} value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} /></Field>
        <Field label="Due"><input type="datetime-local" className={inputClass} value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} /></Field>
        <Field label="Photo under 1 MB"><input ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp" onChange={(event) => {
          const next = event.target.files?.[0] ?? null
          if (next && next.size >= 1024 * 1024) { setError('That image is 1 MB or larger.'); setFile(null); return }
          setError(''); setFile(next)
        }} /></Field>
        {error ? <p className="text-sm text-[var(--danger)]" role="alert">{error}</p> : null}
        <button type="submit" className="min-h-11 rounded-[10px] bg-[var(--fill)] font-semibold text-white disabled:opacity-60" disabled={posting}>{posting ? 'Posting…' : 'Post to the class diary'}</button>
      </form>
    </Card>
  )
}

function ClassQuestions({ homeworkId, classId, teacherId }: { homeworkId: string; classId: string; teacherId: string }) {
  const school = useSchool()
  const students = school.students.filter((student) => student.classId === classId)
  const ids = [...new Set([...students.map((student) => student.id), ...school.submissions.filter((row) => row.homeworkId === homeworkId).map((row) => row.studentId)])]
  if ((school.loading || school.refreshing) && ids.length === 0) return <div className="mt-3 h-24 animate-pulse rounded-xl bg-[var(--surface-2)]" aria-hidden="true" />
  if (ids.length === 0) return <p className="mt-2 text-sm text-[var(--muted)]">No students are on this homework yet.</p>
  return <div className="mt-3 space-y-3">{ids.map((studentId) => <StudentThread key={studentId} homeworkId={homeworkId} classId={classId} teacherId={teacherId} studentId={studentId} />)}</div>
}

function StudentThread({ homeworkId, classId, teacherId, studentId }: { homeworkId: string; classId: string; teacherId: string; studentId: string }) {
  const school = useSchool()
  const { uid, profile } = useSession()
  const toast = useToast()
  const student = school.students.find((row) => row.id === studentId)
  const [messages, setMessages] = useState<{ id: string; authorId: string; body: string; createdAt: string }[]>([])
  const [note, setNote] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    return onSnapshot(query(collection(db, 'homework', homeworkId, 'threads', studentId, 'messages'), orderBy('createdAt')), (snap) => {
      setNote('')
      setMessages(snap.docs.map((row) => ({ id: row.id, ...(row.data() as { authorId: string; body: string; createdAt: string }) })))
    }, () => {
      setMessages([])
      setNote('This thread is not available.')
    })
  }, [homeworkId, studentId])
  return (
    <section className="rounded-xl border border-[var(--border)] p-3">
      <h3 className="font-semibold">{student?.fullName ?? studentId}</h3>
      {note ? <p className="mt-1 text-sm text-[var(--danger)]" role="alert">{note}</p> : null}
      <div className="mt-2 space-y-2">
        {messages.length === 0 && !note ? <p className="text-sm text-[var(--muted)]">No messages yet.</p> : null}
        {messages.map((message) => (
          <article key={message.id}>
            <p className="text-xs font-bold">{message.authorId === teacherId ? 'Teacher' : 'Student'} · {when(message.createdAt)}</p>
            <p>{message.body}</p>
          </article>
        ))}
      </div>
      <form className="mt-2 space-y-2" onSubmit={(event) => {
        event.preventDefault()
        if (!uid) return
        if (body.trim().length < 2) { setError('Write a short reply first.'); return }
        setError('')
        setSending(true)
        void withTimeout((async () => {
          let notifyUid = student?.userId || student?.parentUids.find(Boolean) || ''
          if (!notifyUid) {
            const snap = await getDoc(doc(db, 'students', studentId))
            const data = snap.data() as { userId?: string | null; parentUids?: string[] } | undefined
            notifyUid = data?.userId || data?.parentUids?.find(Boolean) || ''
          }
          if (!notifyUid) throw new Error('There is no guardian or student account to notify.')
          await sendMessage({
            homeworkId, studentId, authorId: uid, body: body.trim(), classId, notifyUid,
            title: `${profile?.displayName ?? 'Teacher'} replied`,
            href: `/homework/${homeworkId}?student=${studentId}`,
          })
        })()).then(() => { setBody(''); toast('Sent in the private thread. No email was sent.') }).catch((reason: unknown) => setError(writeError(reason))).finally(() => setSending(false))
      }}>
        <textarea className={inputClass} value={body} onChange={(event) => setBody(event.target.value)} aria-label={`Reply to ${student?.fullName ?? studentId}`} />
        {error ? <p className="text-sm text-[var(--danger)]" role="alert">{error}</p> : null}
        <button type="submit" className="min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white disabled:opacity-60" disabled={sending}>{sending ? 'Sending…' : 'Send'}</button>
      </form>
    </section>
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
  const [threadNote, setThreadNote] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  useEffect(() => {
    if (!id || !item?.hasImage) { setPhoto(null); return }
    void getDoc(doc(db, 'homework', id, 'media', 'main')).then((snap) => setPhoto((snap.data()?.imageDataUrl as string | undefined) ?? null)).catch(() => setPhoto(null))
  }, [id, item?.hasImage])
  useEffect(() => {
    if (!id || !studentId || profile?.role === 'teacher' || profile?.role === 'principal') return
    return onSnapshot(query(collection(db, 'homework', id, 'threads', studentId, 'messages'), orderBy('createdAt')), (snap) => {
      setThreadNote('')
      setMessages(snap.docs.map((row) => ({ id: row.id, ...(row.data() as { authorId: string; body: string; createdAt: string }) })))
    }, () => {
      setMessages([])
      setThreadNote('This private thread is not available for this homework.')
    })
  }, [id, studentId, profile?.role])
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
          {photo ? <img src={photo} alt="Homework attachment" className="mt-3 max-h-64 rounded-xl" /> : <p className="mt-2 text-sm text-[var(--muted)]">No photo attached. Images must be under 1 MB and are stored in the diary, not Cloud Storage.</p>}
        </Card>
        {profile?.role === 'student' && mine?.state !== 'complete' ? (
          <button type="button" className="min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white" onClick={() => {
            if (!profile.studentId) return
            void withTimeout(completeHomework(id, profile.studentId)).then(() => {
              if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) void confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } })
              toast('Marked complete. Nice work.')
              school.patchSubmission({ homeworkId: id, studentId: profile.studentId ?? '', state: 'complete', completedAt: new Date().toISOString(), flagReason: null })
            }).catch((reason: unknown) => toast(writeError(reason)))
          }}>Mark complete</button>
        ) : null}
        {(profile?.role === 'teacher' || profile?.role === 'principal') ? (
          <Card>
            <h2 className="mb-2 font-semibold">Submissions</h2>
            {school.students.filter((student) => student.classId === item.classId).map((student) => {
              const sub = school.submissions.find((row) => row.homeworkId === id && row.studentId === student.id)
              return <div key={student.id} className="flex flex-wrap items-center justify-between gap-2 py-1 text-sm"><span>{student.fullName}</span><span className="flex items-center gap-2"><Badge tone={statusTone(sub?.state)}>{sub?.state ?? 'pending'}</Badge>{profile?.role === 'teacher' && sub?.state !== 'flagged' ? <button type="button" className="font-semibold text-[var(--warning)]" onClick={() => void withTimeout(flagSubmission(id, student.id, 'Needs a closer look')).then(() => { toast('Flagged for follow-up.'); school.refresh() }).catch((reason: unknown) => toast(writeError(reason)))}>Flag</button> : null}{sub?.flagReason ? <span className="text-xs text-[var(--warning)]">{sub.flagReason}</span> : null}<Link to={`/homework/${id}?student=${student.id}`}>Thread</Link></span></div>
            })}
          </Card>
        ) : null}
      </div>
      <Card>
        <h2 className="font-semibold">Private Q&A</h2>
        <p className="text-xs text-[var(--muted)]">Visible only to this student, their teacher, and linked parents.</p>
        {profile?.role === 'teacher' || profile?.role === 'principal' ? (
          <ClassQuestions homeworkId={id} classId={item.classId} teacherId={item.teacherId} />
        ) : null}
        {profile?.role === 'teacher' || profile?.role === 'principal' ? null : (
          <>
            {threadNote ? <p className="mt-2 text-sm text-[var(--danger)]" role="alert">{threadNote}</p> : null}
            <div className="mt-3 space-y-2">
              {messages.map((message) => (
                <article key={message.id} className={`rounded-xl border p-3 ${message.authorId === item.teacherId ? 'border-l-4 border-l-[var(--teal)]' : 'border-[var(--border)]'}`}>
                  <p className="text-xs font-bold">{message.authorId === item.teacherId ? 'Teacher' : 'Student'} · {when(message.createdAt)}</p>
                  <p>{message.body}</p>
                </article>
              ))}
            </div>
          </>
        )}
        {profile?.role === 'student' ? (
          <form className="mt-3 space-y-2" onSubmit={(event) => {
            event.preventDefault()
            if (body.trim().length < 2 || !uid || !item) { setSendError('Write a short message first.'); return }
            const student = school.students.find((row) => row.id === studentId)
            const notifyUid = profile?.role === 'student' ? item.teacherId : (student?.userId || student?.parentUids.find(Boolean) || '')
            const title = profile?.role === 'student' ? `Question from ${profile.displayName}` : `${profile?.displayName ?? 'Teacher'} replied`
            if (!notifyUid) { setSendError('There is no one to notify on this thread yet.'); return }
            setSendError('')
            setSending(true)
            void withTimeout(sendMessage({
              homeworkId: id, studentId, authorId: uid, body: body.trim(), classId: item.classId, notifyUid, title,
              href: `/homework/${id}?student=${studentId}`,
              kind: profile?.role === 'student' ? 'question' : undefined,
            })).then(() => { setBody(''); toast('Sent in the private thread. No email was sent.') }).catch((reason: unknown) => setSendError(writeError(reason))).finally(() => setSending(false))
          }}>
            <textarea className={inputClass} value={body} onChange={(event) => setBody(event.target.value)} aria-label="Message" />
            {sendError ? <p className="text-sm text-[var(--danger)]" role="alert">{sendError}</p> : null}
            <button type="submit" className="min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white disabled:opacity-60" disabled={sending}>{sending ? 'Sending…' : 'Send'}</button>
          </form>
        ) : null}
      </Card>
    </div>
  )
}
