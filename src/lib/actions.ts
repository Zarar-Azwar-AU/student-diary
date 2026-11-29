import { addDoc, collection, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { compressDiaryImage } from './images'
import { db } from './firebase'
import { SCHOOL_ID, SIMULATED, type AttendanceMark, type AttendanceStatus } from './types'

export async function saveAttendance(input: {
  classId: string
  date: string
  marks: Record<string, AttendanceMark>
  previous: Record<string, AttendanceMark>
  actorId: string
  students: { id: string; fullName: string; parentUids: string[] }[]
}) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'attendance', `${input.date}_${input.classId}`), {
    schoolId: SCHOOL_ID,
    classId: input.classId,
    date: input.date,
    marks: input.marks,
    recordedBy: input.actorId,
  })
  let notified = 0
  for (const student of input.students) {
    const next = input.marks[student.id]
    if (!next) continue
    batch.set(doc(db, 'marks', `${input.date}_${student.id}`), {
      schoolId: SCHOOL_ID,
      classId: input.classId,
      studentId: student.id,
      date: input.date,
      status: next.status,
      note: next.note,
      recordedBy: input.actorId,
    })
    const prev = input.previous[student.id]
    if (next.status !== 'absent' && next.status !== 'late') continue
    if (prev?.status === next.status) continue
    for (const uid of student.parentUids) {
      const ref = doc(collection(db, 'notifications'))
      batch.set(ref, {
        schoolId: SCHOOL_ID,
        uid,
        classId: input.classId,
        priority: next.status === 'absent' ? 'urgent' : 'action',
        title: `${student.fullName} was marked ${next.status}`,
        body: `${input.date}. ${SIMULATED}`,
        href: '/timeline',
        readAt: null,
        deliveryLabel: SIMULATED,
        createdAt: new Date().toISOString(),
      })
      notified += 1
    }
  }
  batch.set(doc(collection(db, 'auditLogs')), {
    schoolId: SCHOOL_ID,
    actorId: input.actorId,
    action: 'attendance.save',
    classId: input.classId,
    date: input.date,
    detail: `${input.date} ${input.classId}. ${notified} guardian notices. ${SIMULATED}`,
    createdAt: new Date().toISOString(),
  })
  await batch.commit()
  return notified
}

export async function createHomework(input: {
  classId: string
  teacherId: string
  subject: string
  title: string
  instructions: string
  dueAt: string
  studentIds: string[]
  file?: File | null
}) {
  const refDoc = doc(collection(db, 'homework'))
  const imageDataUrl = input.file ? await compressDiaryImage(input.file) : null
  const batch = writeBatch(db)
  batch.set(refDoc, {
    schoolId: SCHOOL_ID,
    classId: input.classId,
    teacherId: input.teacherId,
    subject: input.subject,
    title: input.title,
    instructions: input.instructions,
    dueAt: input.dueAt,
    imageDataUrl,
    createdAt: new Date().toISOString(),
  })
  for (const studentId of input.studentIds) {
    batch.set(doc(db, 'homework', refDoc.id, 'submissions', studentId), {
      state: 'pending', completedAt: null, flagReason: null,
    })
  }
  await batch.commit()
  return refDoc.id
}

export async function completeHomework(homeworkId: string, studentId: string) {
  await updateDoc(doc(db, 'homework', homeworkId, 'submissions', studentId), {
    state: 'complete', completedAt: new Date().toISOString(),
  })
}

export async function flagSubmission(homeworkId: string, studentId: string, reason: string) {
  await updateDoc(doc(db, 'homework', homeworkId, 'submissions', studentId), {
    state: 'flagged', flagReason: reason,
  })
}

export async function sendMessage(input: { homeworkId: string; studentId: string; authorId: string; body: string; classId: string; notifyUid: string; title: string; href: string; kind?: 'question' }) {
  await addDoc(collection(db, 'homework', input.homeworkId, 'threads', input.studentId, 'messages'), {
    authorId: input.authorId, body: input.body, createdAt: new Date().toISOString(),
  })
  const notice: Record<string, unknown> = {
    schoolId: SCHOOL_ID,
    uid: input.notifyUid,
    classId: input.classId,
    priority: 'action',
    title: input.title,
    body: `${input.body.slice(0, 140)} ${SIMULATED}`,
    href: input.href,
    readAt: null,
    deliveryLabel: SIMULATED,
    createdAt: new Date().toISOString(),
  }
  if (input.kind) notice.kind = input.kind
  await addDoc(collection(db, 'notifications'), notice)
}

export async function acknowledge(input: { announcementId: string; uid: string; studentId: string | null; signature: string }) {
  await setDoc(doc(db, 'announcements', input.announcementId, 'reads', input.uid), {
    readAt: new Date().toISOString(),
    signedAt: new Date().toISOString(),
    signature: input.signature,
    studentId: input.studentId,
  })
}

export async function respondMeeting(id: string, response: 'accepted' | 'declined', principalId: string) {
  await updateDoc(doc(db, 'meetings', id), { response, updatedAt: new Date().toISOString() })
  await addDoc(collection(db, 'notifications'), {
    schoolId: SCHOOL_ID,
    uid: principalId,
    priority: 'action',
    title: `Meeting ${response}`,
    body: `A parent ${response} a meeting. ${SIMULATED}`,
    href: '/meetings',
    readAt: null,
    deliveryLabel: SIMULATED,
    createdAt: new Date().toISOString(),
  })
}

export async function createMeeting(data: Record<string, unknown>) {
  await addDoc(collection(db, 'meetings'), { schoolId: SCHOOL_ID, response: 'pending', updatedAt: new Date().toISOString(), ...data })
}

export async function createNote(data: Record<string, unknown>) {
  await addDoc(collection(db, 'notes'), { schoolId: SCHOOL_ID, createdAt: new Date().toISOString(), ...data })
}

export async function createKudos(data: Record<string, unknown>) {
  await addDoc(collection(db, 'kudos'), { schoolId: SCHOOL_ID, createdAt: new Date().toISOString(), ...data })
}

export async function createAnnouncement(data: Record<string, unknown>) {
  const ref = doc(collection(db, 'announcements'))
  await setDoc(ref, { schoolId: SCHOOL_ID, createdAt: new Date().toISOString(), ...data })
  return ref.id
}

export async function markRead(id: string) {
  await updateDoc(doc(db, 'notifications', id), { readAt: new Date().toISOString() })
}

export async function notifyMany(rows: { uid: string; classId?: string | null; kind?: 'circular' | 'meeting' | 'fyi' | 'urgent'; priority: string; title: string; body: string; href: string }[]) {
  const batch = writeBatch(db)
  for (const row of rows) {
    const notice: Record<string, unknown> = {
      schoolId: SCHOOL_ID,
      readAt: null,
      deliveryLabel: SIMULATED,
      createdAt: new Date().toISOString(),
      classId: row.classId ?? null,
      ...row,
      body: `${row.body} ${SIMULATED}`,
    }
    if (!row.kind) delete notice.kind
    batch.set(doc(collection(db, 'notifications')), notice)
  }
  if (rows.length) await batch.commit()
}

export async function audit(actorId: string, action: string, detail: string, target: Record<string, string | null> = {}) {
  const data: Record<string, unknown> = { schoolId: SCHOOL_ID, actorId, action, detail, createdAt: new Date().toISOString() }
  for (const [key, value] of Object.entries(target)) data[key] = value
  await addDoc(collection(db, 'auditLogs'), data)
}

export function cycleStatus(current: AttendanceStatus | null): AttendanceStatus {
  const order: AttendanceStatus[] = ['present', 'late', 'absent', 'excused']
  const index = current ? order.indexOf(current) : -1
  return order[(index + 1) % order.length]
}
