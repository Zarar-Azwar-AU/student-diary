import { addDoc, collection, doc, getDoc, increment, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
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
    batch.set(doc(db, 'familyBrief', student.id), {
      schoolId: SCHOOL_ID, studentId: student.id, fullName: student.fullName, classId: input.classId,
      parentUids: student.parentUids, todayStatus: next.status,
    }, { merge: true })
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
  const roll = { present: 0, late: 0, absent: 0, excused: 0 }
  for (const mark of Object.values(input.marks)) {
    if (mark.status in roll) roll[mark.status] += 1
  }
  batch.set(doc(db, 'classSummary', input.classId), { schoolId: SCHOOL_ID, classId: input.classId, marked: true }, { merge: true })
  if ((await getDoc(doc(db, 'schoolSummary', SCHOOL_ID))).exists()) {
    batch.update(doc(db, 'schoolSummary', SCHOOL_ID), {
      [`classes.${input.classId}.today`]: roll,
      [`classes.${input.classId}.history.${input.date}`]: roll,
      updatedAt: new Date().toISOString(),
    })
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
  roster?: { id: string; parentUids: string[] }[]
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
    hasImage: Boolean(imageDataUrl),
    pendingCount: input.studentIds.length,
    completeCount: 0,
    flaggedCount: 0,
    createdAt: new Date().toISOString(),
  })
  if (imageDataUrl) batch.set(doc(db, 'homework', refDoc.id, 'media', 'main'), { imageDataUrl })
  for (const studentId of input.studentIds) {
    batch.set(doc(db, 'homework', refDoc.id, 'submissions', studentId), {
      state: 'pending', completedAt: null, flagReason: null,
    })
    const parents = input.roster?.find((student) => student.id === studentId)?.parentUids ?? []
    batch.set(doc(db, 'diaryCards', `${refDoc.id}_${studentId}`), {
      schoolId: SCHOOL_ID, homeworkId: refDoc.id, studentId, classId: input.classId, title: input.title.trim(),
      subject: input.subject, dueAt: input.dueAt, state: 'pending', hasImage: Boolean(imageDataUrl), parentUids: parents,
    })
  }
  batch.set(doc(db, 'classSummary', input.classId), {
    schoolId: SCHOOL_ID,
    classId: input.classId,
    homework: { [refDoc.id]: { title: input.title.trim(), subject: input.subject, dueAt: input.dueAt, completeCount: 0, pendingCount: input.studentIds.length, flaggedCount: 0 } },
  }, { mergeFields: [`homework.${refDoc.id}`, 'schoolId', 'classId'] })
  if ((await getDoc(doc(db, 'schoolSummary', SCHOOL_ID))).exists()) {
    batch.update(doc(db, 'schoolSummary', SCHOOL_ID), { homeworkTotal: increment(input.studentIds.length), updatedAt: new Date().toISOString() })
  }
  await batch.commit()
  return refDoc.id
}

export async function completeHomework(homeworkId: string, studentId: string) {
  const homeworkRef = doc(db, 'homework', homeworkId)
  const current = await getDoc(homeworkRef)
  const batch = writeBatch(db)
  batch.update(doc(db, 'homework', homeworkId, 'submissions', studentId), {
    state: 'complete', completedAt: new Date().toISOString(),
  })
  if (typeof current.data()?.pendingCount === 'number') {
    batch.update(homeworkRef, { pendingCount: increment(-1), completeCount: increment(1) })
  }
  const cardRef = doc(db, 'diaryCards', `${homeworkId}_${studentId}`)
  const card = await getDoc(cardRef)
  if (card.exists()) batch.update(cardRef, { state: 'complete', completedAt: new Date().toISOString() })
  const classId = current.data()?.classId
  if (typeof classId === 'string') {
    batch.update(doc(db, 'classSummary', classId), {
      [`homework.${homeworkId}.completeCount`]: increment(1),
      [`homework.${homeworkId}.pendingCount`]: increment(-1),
      progressHomeworkId: homeworkId,
    })
  }
  batch.update(doc(db, 'schoolSummary', SCHOOL_ID), {
    homeworkComplete: increment(1),
    updatedAt: new Date().toISOString(),
    lastCompletion: { homeworkId, studentId },
  })
  try {
    await batch.commit()
  } catch {
    const fallback = writeBatch(db)
    fallback.update(doc(db, 'homework', homeworkId, 'submissions', studentId), {
      state: 'complete', completedAt: new Date().toISOString(),
    })
    if (typeof current.data()?.pendingCount === 'number') {
      fallback.update(homeworkRef, { pendingCount: increment(-1), completeCount: increment(1) })
    }
    if (card.exists()) fallback.update(cardRef, { state: 'complete', completedAt: new Date().toISOString() })
    await fallback.commit()
  }
}

export async function flagSubmission(homeworkId: string, studentId: string, reason: string) {
  const homeworkRef = doc(db, 'homework', homeworkId)
  const current = await getDoc(homeworkRef)
  const submissionRef = doc(db, 'homework', homeworkId, 'submissions', studentId)
  const submission = await getDoc(submissionRef)
  const batch = writeBatch(db)
  batch.update(submissionRef, { state: 'flagged', flagReason: reason })
  const counts = current.data()
  const previous = submission.data()?.state
  if (typeof counts?.pendingCount === 'number' && previous && previous !== 'flagged') {
    const patch: Record<string, unknown> = { flaggedCount: increment(1) }
    if (previous === 'complete') patch.completeCount = increment(-1)
    else patch.pendingCount = increment(-1)
    batch.update(homeworkRef, patch)
  }
  const cardRef = doc(db, 'diaryCards', `${homeworkId}_${studentId}`)
  if ((await getDoc(cardRef)).exists()) batch.update(cardRef, { state: 'flagged' })
  const classId = current.data()?.classId
  if (typeof classId === 'string' && previous && previous !== 'flagged' && (await getDoc(doc(db, 'classSummary', classId))).exists()) {
    const patch: Record<string, unknown> = { [`homework.${homeworkId}.flaggedCount`]: increment(1) }
    patch[`homework.${homeworkId}.${previous === 'complete' ? 'completeCount' : 'pendingCount'}`] = increment(-1)
    batch.update(doc(db, 'classSummary', classId), patch)
    if (previous === 'complete' && (await getDoc(doc(db, 'schoolSummary', SCHOOL_ID))).exists()) {
      batch.update(doc(db, 'schoolSummary', SCHOOL_ID), { homeworkComplete: increment(-1), updatedAt: new Date().toISOString() })
    }
  }
  await batch.commit()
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
  const ref = doc(db, 'announcements', input.announcementId)
  const current = await getDoc(ref)
  const batch = writeBatch(db)
  batch.set(doc(db, 'announcements', input.announcementId, 'reads', input.uid), {
    readAt: new Date().toISOString(),
    signedAt: new Date().toISOString(),
    signature: input.signature,
    studentId: input.studentId,
  })
  if (typeof current.data()?.signedCount === 'number') batch.update(ref, { signedCount: increment(1) })
  await batch.commit()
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
  const ref = await addDoc(collection(db, 'meetings'), { schoolId: SCHOOL_ID, response: 'pending', updatedAt: new Date().toISOString(), ...data })
  await updateDoc(doc(db, 'schoolSummary', SCHOOL_ID), {
    [`meetings.${ref.id}`]: { id: ref.id, title: String(data.title ?? 'Meeting'), response: 'pending' },
    pendingMeetings: increment(1),
    updatedAt: new Date().toISOString(),
  }).catch(() => undefined)
}

export async function createNote(data: Record<string, unknown>) {
  const createdAt = new Date().toISOString()
  await addDoc(collection(db, 'notes'), { schoolId: SCHOOL_ID, createdAt, ...data })
  if (typeof data.studentId === 'string' && typeof data.classId === 'string' && typeof data.body === 'string') {
    await setDoc(doc(db, 'familyBrief', data.studentId), { schoolId: SCHOOL_ID, classId: data.classId, studentId: data.studentId, noteBody: data.body, noteAt: createdAt }, { merge: true })
    await setDoc(doc(db, 'classSummary', data.classId), {
      schoolId: SCHOOL_ID, classId: data.classId,
      recentNotes: { [data.studentId]: { id: data.studentId, body: data.body, createdAt } },
    }, { mergeFields: [`recentNotes.${data.studentId}`, 'schoolId', 'classId'] }).catch(() => undefined)
  }
}

export async function createKudos(data: Record<string, unknown>) {
  const createdAt = new Date().toISOString()
  await addDoc(collection(db, 'kudos'), { schoolId: SCHOOL_ID, createdAt, ...data })
  if (typeof data.studentId === 'string' && typeof data.classId === 'string' && typeof data.note === 'string' && typeof data.category === 'string') {
    await setDoc(doc(db, 'familyBrief', data.studentId), {
      schoolId: SCHOOL_ID, classId: data.classId, studentId: data.studentId, kudosLabel: data.note, kudosCategory: data.category, kudosCount: increment(1),
    }, { merge: true })
  }
}

export async function createAnnouncement(data: Record<string, unknown>) {
  const ref = doc(collection(db, 'announcements'))
  await setDoc(ref, { schoolId: SCHOOL_ID, signedCount: 0, audienceCount: 0, createdAt: new Date().toISOString(), ...data })
  await updateDoc(doc(db, 'schoolSummary', SCHOOL_ID), {
    [`announcements.${ref.id}`]: { id: ref.id, title: String(data.title ?? 'Circular'), signedCount: 0, audienceCount: 0 },
    updatedAt: new Date().toISOString(),
  }).catch(() => undefined)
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
