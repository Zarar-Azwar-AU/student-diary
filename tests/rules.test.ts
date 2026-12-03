import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore'
import { acknowledge, completeHomework, createHomework, saveAttendance } from '../src/lib/actions'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment

const user = (role: string, extra: Record<string, unknown>) => ({
  email: `${role}@oakridge.test`,
  displayName: role,
  role,
  initials: 'OK',
  color: '#2563EB',
  schoolId: 'oakridge',
  active: true,
  classIds: [],
  childIds: [],
  childClassIds: [],
  studentId: null,
  phone: null,
  ...extra,
})

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'schooldiary-cd899',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  })
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'users/admin_imran'), user('admin', {}))
    await setDoc(doc(db, 'users/teacher_tahira'), user('teacher', { classIds: ['class_5b'] }))
    await setDoc(doc(db, 'users/teacher_omar'), user('teacher', { classIds: ['class_7a'] }))
    await setDoc(doc(db, 'users/student_saad'), user('student', { studentId: 'stu_saad', classIds: ['class_5b'] }))
    await setDoc(doc(db, 'users/parent_ayesha'), user('parent', { childIds: ['stu_saad', 'stu_zara'], childClassIds: ['class_5b', 'class_7a'] }))
    await setDoc(doc(db, 'users/parent_other'), user('parent', { childIds: ['stu_other'], childClassIds: ['class_6a'] }))
    await setDoc(doc(db, 'notes/note_saad'), { schoolId: 'oakridge', studentId: 'stu_saad', classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Math', body: 'Saad is doing well in class.', createdAt: '2026-11-01T00:00:00.000Z' })
    await setDoc(doc(db, 'notes/note_zara'), { schoolId: 'oakridge', studentId: 'stu_zara', classId: 'class_7a', teacherId: 'teacher_omar', subject: 'English', body: 'Zara wrote a strong opening.', createdAt: '2026-11-01T00:00:00.000Z' })
    await setDoc(doc(db, 'notes/note_other'), { schoolId: 'oakridge', studentId: 'stu_other', classId: 'class_6a', teacherId: 'teacher_omar', subject: 'Science', body: 'Private to another family.', createdAt: '2026-11-01T00:00:00.000Z' })
    await setDoc(doc(db, 'homework/hw1'), { schoolId: 'oakridge', classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Fractions', instructions: 'Show your steps in the notebook.', dueAt: '2026-11-30T00:00:00.000Z', imageDataUrl: null, createdAt: '2026-11-01T00:00:00.000Z' })
  })
})

afterAll(async () => {
  await env.cleanup()
})

const attendance = (classId: string, extra: Record<string, unknown> = {}) => ({
  schoolId: 'oakridge',
  classId,
  date: '2026-11-27',
  marks: { stu_saad: { status: 'present', note: '' } },
  recordedBy: 'teacher_tahira',
  ...extra,
})

describe('firestore rules', () => {
  it('stops a student from reading another student’s note', async () => {
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertFails(getDoc(doc(saad, 'notes/note_zara')))
    await assertSucceeds(getDoc(doc(saad, 'notes/note_saad')))
  })

  it('lets a parent read only linked children', async () => {
    const ayesha = env.authenticatedContext('parent_ayesha').firestore()
    await assertSucceeds(getDoc(doc(ayesha, 'notes/note_saad')))
    await assertSucceeds(getDoc(doc(ayesha, 'notes/note_zara')))
    await assertFails(getDoc(doc(ayesha, 'notes/note_other')))
  })

  it('stops an admin from writing attendance or notes', async () => {
    const admin = env.authenticatedContext('admin_imran').firestore()
    await assertFails(setDoc(doc(admin, 'attendance/2026-11-27_class_5b'), attendance('class_5b')))
    await assertFails(setDoc(doc(admin, 'notes/note_new'), {
      schoolId: 'oakridge', studentId: 'stu_saad', classId: 'class_5b', teacherId: 'admin_imran', subject: 'Math', body: 'Admin should not write this note.', createdAt: '2026-11-02T00:00:00.000Z',
    }))
    await assertFails(setDoc(doc(admin, 'attendance/import_class_5b'), attendance('class_5b', { importBatch: true })))
    await assertFails(setDoc(doc(admin, 'notes/note_saad'), {
      schoolId: 'oakridge', studentId: 'stu_saad', classId: 'class_5b', teacherId: 'admin_imran', subject: 'Math', body: 'Admin should not overwrite this note.', createdAt: '2026-11-02T00:00:00.000Z', importBatch: true,
    }))
  })

  it('limits a teacher to assigned classes', async () => {
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    await assertSucceeds(setDoc(doc(tahira, 'attendance/today_class_5b'), attendance('class_5b')))
    await assertFails(setDoc(doc(tahira, 'attendance/today_class_7a'), attendance('class_7a')))
    await assertFails(getDoc(doc(tahira, 'notes/note_zara')))
    await assertSucceeds(getDoc(doc(tahira, 'notes/note_saad')))
  })

  it('keeps homework threads private to the student, teacher, and linked parent', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'homework/hw1/threads/stu_saad/messages/m1'), {
        authorId: 'student_saad', body: 'May I use a pencil?', createdAt: '2026-11-02T00:00:00.000Z',
      })
    })
    const other = env.authenticatedContext('parent_other').firestore()
    await assertFails(getDoc(doc(other, 'homework/hw1/threads/stu_saad/messages/m1')))
    const ayesha = env.authenticatedContext('parent_ayesha').firestore()
    await assertSucceeds(getDoc(doc(ayesha, 'homework/hw1/threads/stu_saad/messages/m1')))
  })
})

describe('homework images and bootstrap', () => {
  const homework = (imageDataUrl: string | null) => ({
    schoolId: 'oakridge',
    classId: 'class_5b',
    teacherId: 'teacher_tahira',
    subject: 'Mathematics',
    title: 'Photo task',
    instructions: 'Upload a photo of the notebook page.',
    dueAt: '2026-11-30T00:00:00.000Z',
    imageDataUrl,
    createdAt: '2026-11-02T00:00:00.000Z',
  })

  it('accepts a compressed image data URL and rejects other payloads', async () => {
    const teacher = env.authenticatedContext('teacher_tahira').firestore()
    const student = env.authenticatedContext('student_saad').firestore()
    await assertSucceeds(setDoc(doc(teacher, 'homework/photo_ok'), homework('data:image/jpeg;base64,abc123+/')))
    await assertFails(setDoc(doc(teacher, 'homework/photo_bad'), homework('data:text/plain;base64,abc')))
    await assertFails(setDoc(doc(teacher, 'homework/photo_big'), homework(`data:image/png;base64,${'A'.repeat(700000)}`)))
    await assertFails(setDoc(doc(student, 'homework/photo_student'), homework('data:image/png;base64,aaaa')))
  })

  it('lets the first signed-in user bootstrap an admin profile once', async () => {
    const fresh = env.authenticatedContext('fresh_admin', { email: 'imran.qureshi@oakridge.test' }).firestore()
    await assertSucceeds(setDoc(doc(fresh, 'meta/bootstrap'), { ownerUid: 'fresh_admin', done: false }))
    await assertSucceeds(setDoc(doc(fresh, 'users/fresh_admin'), user('admin', { email: 'imran.qureshi@oakridge.test' })))
    await assertSucceeds(updateDoc(doc(fresh, 'meta/bootstrap'), { done: true }))
    await assertFails(updateDoc(doc(fresh, 'meta/bootstrap'), { done: false }))
  })
})

describe('privacy boundaries from the live report', () => {
  const mark = (studentId: string, status = 'present') => ({
    schoolId: 'oakridge', classId: 'class_5b', studentId, date: '2026-11-27', status, note: status === 'late' ? 'After the bell' : '', recordedBy: 'teacher_tahira',
  })

  it('stops a profile-less account and a student from reading the user directory or classes', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'classes/class_5b'), { schoolId: 'oakridge', code: '5-B', name: 'Grade 5-B', grade: '5', section: 'B', room: '104', leadTeacherId: 'teacher_tahira', teacherIds: ['teacher_tahira'] })
    })
    const stranger = env.authenticatedContext('stranger').firestore()
    await assertFails(getDocs(collection(stranger, 'users')))
    await assertFails(getDocs(collection(stranger, 'classes')))
    await assertFails(getDoc(doc(stranger, 'users/student_saad')))
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertFails(getDocs(collection(saad, 'users')))
    await assertFails(getDoc(doc(saad, 'users/parent_ayesha')))
    await assertSucceeds(getDoc(doc(saad, 'users/student_saad')))
  })

  it('gives students and parents only their own attendance marks', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore()
      await setDoc(doc(database, 'attendance/2026-11-27_class_5b'), attendance('class_5b'))
      await setDoc(doc(database, 'marks/2026-11-27_stu_saad'), mark('stu_saad', 'late'))
      await setDoc(doc(database, 'marks/2026-11-27_stu_ali'), mark('stu_ali', 'absent'))
    })
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertFails(getDoc(doc(saad, 'attendance/2026-11-27_class_5b')))
    await assertSucceeds(getDoc(doc(saad, 'marks/2026-11-27_stu_saad')))
    await assertFails(getDoc(doc(saad, 'marks/2026-11-27_stu_ali')))
    const ayesha = env.authenticatedContext('parent_ayesha').firestore()
    await assertFails(getDoc(doc(ayesha, 'attendance/2026-11-27_class_5b')))
    await assertSucceeds(getDoc(doc(ayesha, 'marks/2026-11-27_stu_saad')))
    await assertFails(getDoc(doc(ayesha, 'marks/2026-11-27_stu_ali')))
  })

  it('stops forged audit entries, spoofed notifications, and stray circular receipts', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'announcements/ann_trip'), { schoolId: 'oakridge', scope: 'school', classId: null, title: 'Trip', body: 'Read this notice before Friday.', requiresAck: true, authorId: 'admin_imran', createdAt: '2026-11-01T00:00:00.000Z' })
      await setDoc(doc(context.firestore(), 'announcements/ann_trip/reads/parent_ayesha'), { readAt: '2026-11-01T00:00:00.000Z', signedAt: '2026-11-01T00:00:00.000Z', signature: 'Ayesha', studentId: 'stu_saad' })
    })
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertFails(setDoc(doc(saad, 'auditLogs/forged'), { schoolId: 'oakridge', actorId: 'student_saad', action: 'perm.test', detail: 'nope', createdAt: '2026-11-02T00:00:00.000Z' }))
    await assertFails(getDocs(collection(saad, 'announcements/ann_trip/reads')))
    await assertFails(setDoc(doc(saad, 'announcements/missing/reads/student_saad'), { readAt: '2026-11-02T00:00:00.000Z', signedAt: null, signature: null, studentId: 'stu_saad' }))
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    await assertFails(setDoc(doc(tahira, 'notifications/spoof'), { schoolId: 'oakridge', uid: 'parent_other', classId: 'class_5b', priority: 'urgent', title: 'Spoof', body: 'no', href: '/', readAt: null, deliveryLabel: 'sim', createdAt: '2026-11-02T00:00:00.000Z' }))
    await assertSucceeds(setDoc(doc(tahira, 'notifications/real'), { schoolId: 'oakridge', uid: 'parent_ayesha', classId: 'class_5b', priority: 'action', title: 'Saad Khan was marked late', body: 'sim', href: '/timeline', readAt: null, deliveryLabel: 'sim', createdAt: '2026-11-02T00:00:00.000Z' }))
    await assertFails(setDoc(doc(tahira, 'auditLogs/invented'), { schoolId: 'oakridge', actorId: 'teacher_tahira', action: 'attendance.save', classId: 'class_5b', date: '2026-11-27', detail: 'Saved a private note that never happened.', createdAt: '2026-11-02T00:00:00.000Z' }))
    await assertSucceeds(setDoc(doc(tahira, 'auditLogs/ok'), { schoolId: 'oakridge', actorId: 'teacher_tahira', action: 'attendance.save', classId: 'class_5b', date: '2026-11-27', detail: '2026-11-27 class_5b. 1 guardian notices. In-app only. No email, SMS, or WhatsApp was sent.', createdAt: '2026-11-02T00:00:00.000Z' }))
  })

  it('lets a student mark only their own work complete', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'homework/hw1/submissions/stu_saad'), { state: 'pending', completedAt: null, flagReason: 'Watch this', importBatch: true })
    })
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertFails(setDoc(doc(saad, 'homework/hw1/submissions/stu_saad'), { state: 'graded-A+', completedAt: '2026-11-02T00:00:00.000Z', flagReason: null }))
    await assertSucceeds(updateDoc(doc(saad, 'homework/hw1/submissions/stu_saad'), { state: 'complete', completedAt: '2026-11-02T00:00:00.000Z' }))
    await env.withSecurityRulesDisabled(async (context) => {
      const after = await getDoc(doc(context.firestore(), 'homework/hw1/submissions/stu_saad'))
      if (after.data()?.flagReason !== 'Watch this') throw new Error('flag was wiped')
    })
  })

  it('accepts a teacher batch of homework plus submissions', async () => {
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    const batch = writeBatch(tahira)
    batch.set(doc(tahira, 'homework/batch_hw'), {
      schoolId: 'oakridge', classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Batched task',
      instructions: 'Show the working in your notebook.', dueAt: '2026-12-02T00:00:00.000Z', imageDataUrl: null, createdAt: '2026-11-29T00:00:00.000Z',
    })
    batch.set(doc(tahira, 'homework/batch_hw/submissions/stu_saad'), { state: 'pending', completedAt: null, flagReason: null })
    batch.set(doc(tahira, 'homework/batch_hw/submissions/stu_ali'), { state: 'pending', completedAt: null, flagReason: null })
    await assertSucceeds(batch.commit())
  })

  it('stops an admin from forging academic writes with importBatch', async () => {
    const admin = env.authenticatedContext('admin_imran').firestore()
    await assertFails(setDoc(doc(admin, 'homework/hw1/threads/stu_saad/messages/forged'), { authorId: 'teacher_tahira', body: 'Forged reply', createdAt: '2026-11-02T00:00:00.000Z', importBatch: true }))
    await assertFails(setDoc(doc(admin, 'kudos/forged'), { schoolId: 'oakridge', studentId: 'stu_saad', classId: 'class_5b', teacherId: 'teacher_tahira', category: 'Kindness', note: 'Forged', createdAt: '2026-11-02T00:00:00.000Z', importBatch: true }))
    await assertFails(setDoc(doc(admin, 'notifications/forged'), { schoolId: 'oakridge', uid: 'parent_ayesha', priority: 'urgent', title: 'Forged', body: 'now', href: '/', readAt: null, deliveryLabel: 'sim', createdAt: '2026-11-02T00:00:00.000Z', importBatch: true }))
    await assertFails(setDoc(doc(admin, 'meetings/forged'), { schoolId: 'oakridge', classId: 'class_5b', title: 'Forged', studentId: 'stu_saad', parentId: 'parent_ayesha', teacherId: 'teacher_tahira', scheduledBy: 'admin_imran', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-01T00:00:00.000Z', location: 'Room', agenda: 'No', response: 'pending', updatedAt: '2026-11-02T00:00:00.000Z', importBatch: true }))
  })

  it('lets a student notify their teacher only with a question notice', async () => {
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertFails(setDoc(doc(saad, 'notifications/free'), { schoolId: 'oakridge', uid: 'teacher_tahira', classId: 'class_5b', priority: 'urgent', title: 'Anything', body: 'Free text', href: '/today', readAt: null, deliveryLabel: 'sim', createdAt: '2026-11-02T00:00:00.000Z' }))
    await assertSucceeds(setDoc(doc(saad, 'notifications/question'), {
      schoolId: 'oakridge', uid: 'teacher_tahira', classId: 'class_5b', kind: 'question', priority: 'action',
      title: 'Question from Saad Khan', body: 'May I use a pencil? In-app only. No email, SMS, or WhatsApp was sent.',
      href: '/homework/hw1?student=stu_saad', readAt: null, deliveryLabel: 'In-app only. No email, SMS, or WhatsApp was sent.', createdAt: '2026-11-02T00:00:00.000Z',
    }))
  })

  it('hides other inboxes from the principal and meta from a profile-less account', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore()
      await setDoc(doc(database, 'notifications/parent_note'), { schoolId: 'oakridge', uid: 'parent_ayesha', priority: 'action', title: 'Private', body: 'Only Ayesha should read this body.', href: '/today', readAt: null, deliveryLabel: 'sim', createdAt: '2026-11-02T00:00:00.000Z' })
      await setDoc(doc(database, 'meta/bootstrap'), { ownerUid: 'admin_imran', done: true })
    })
    const principal = env.authenticatedContext('uid_parveen').firestore()
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'users/uid_parveen'), user('principal', {}))
    })
    await assertFails(getDoc(doc(principal, 'notifications/parent_note')))
    const stranger = env.authenticatedContext('stranger_meta').firestore()
    await assertFails(getDoc(doc(stranger, 'meta/bootstrap')))
    await assertFails(getDocs(collection(stranger, 'meta')))
  })

  it('writes reset rows only with the signed-in teacher id', async () => {
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    const homework = {
      schoolId: 'oakridge', classId: 'class_5b', subject: 'Mathematics', title: 'Reset task',
      instructions: 'Show the working in your notebook.', dueAt: '2026-12-02T00:00:00.000Z', imageDataUrl: null, createdAt: '2026-11-29T00:00:00.000Z',
    }
    await assertSucceeds(setDoc(doc(tahira, 'homework/reset_hw'), { ...homework, teacherId: 'teacher_tahira' }))
    await assertFails(setDoc(doc(tahira, 'homework/reset_bad'), { ...homework, teacherId: 'uid_tahira' }))
    await assertFails(setDoc(doc(tahira, 'notes/reset_bad'), { schoolId: 'oakridge', studentId: 'stu_saad', classId: 'class_5b', teacherId: 'uid_tahira', subject: 'Math', body: 'Placeholder author.', createdAt: '2026-11-29T00:00:00.000Z' }))
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'announcements/ann_real'), { schoolId: 'oakridge', scope: 'class', classId: 'class_5b', title: 'Library returns', body: 'Bring the books back tomorrow please.', requiresAck: false, authorId: 'teacher_tahira', createdAt: '2026-11-29T00:00:00.000Z' })
    })
    await assertFails(setDoc(doc(tahira, 'auditLogs/missing-circular'), { schoolId: 'oakridge', actorId: 'teacher_tahira', action: 'circular.publish', classId: 'class_5b', announcementId: 'missing', detail: 'Library returns', createdAt: '2026-11-29T00:00:00.000Z' }))
    await assertSucceeds(setDoc(doc(tahira, 'auditLogs/real-circular'), { schoolId: 'oakridge', actorId: 'teacher_tahira', action: 'circular.publish', classId: 'class_5b', announcementId: 'ann_real', detail: 'Library returns', createdAt: '2026-11-29T00:00:00.000Z' }))
    const admin = env.authenticatedContext('admin_imran').firestore()
    await assertFails(setDoc(doc(admin, 'announcements/ann_real/reads/parent_ayesha'), { readAt: '2026-11-29T00:00:00.000Z', signedAt: '2026-11-29T00:00:00.000Z', signature: 'Forged', studentId: 'stu_saad' }))
  })

  it('lets a principal send only structured notices', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'users/principal_parveen'), user('principal', {}))
    })
    const principal = env.authenticatedContext('principal_parveen').firestore()
    await assertFails(setDoc(doc(principal, 'notifications/free'), { schoolId: 'oakridge', uid: 'parent_ayesha', priority: 'urgent', title: 'Come now', body: 'Free text', href: '/today', readAt: null, deliveryLabel: 'sim', createdAt: '2026-11-29T00:00:00.000Z' }))
    await assertSucceeds(setDoc(doc(principal, 'notifications/urgent_ok'), {
      schoolId: 'oakridge', uid: 'parent_ayesha', kind: 'urgent', priority: 'urgent', title: 'Urgent: Gate closes early',
      body: 'The south gate closes at 14:00. In-app only. No email, SMS, or WhatsApp was sent.',
      href: '/timeline', readAt: null, deliveryLabel: 'In-app only. No email, SMS, or WhatsApp was sent.', createdAt: '2026-11-29T00:00:00.000Z',
    }))
    const admin = env.authenticatedContext('admin_imran').firestore()
    await assertFails(getDoc(doc(admin, 'notifications/urgent_ok')))
  })

  it('stores homework photos beside the list and keeps completion counts honest', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'homework/hw1'), {
        schoolId: 'oakridge', classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Fractions',
        instructions: 'Show your steps in the notebook.', dueAt: '2026-11-30T00:00:00.000Z', hasImage: true,
        pendingCount: 1, completeCount: 0, flaggedCount: 0, createdAt: '2026-11-01T00:00:00.000Z',
      })
      await setDoc(doc(context.firestore(), 'homework/hw1/submissions/stu_saad'), { state: 'pending', completedAt: null, flagReason: null })
    })
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    const saad = env.authenticatedContext('student_saad').firestore()
    const photo = `data:image/png;base64,${'A'.repeat(80)}`
    await assertSucceeds(setDoc(doc(tahira, 'homework/hw1/media/main'), { imageDataUrl: photo }))
    await assertSucceeds(getDoc(doc(saad, 'homework/hw1/media/main')))
    await assertFails(setDoc(doc(saad, 'homework/hw1/media/main'), { imageDataUrl: photo }))
    const batch = writeBatch(saad)
    batch.update(doc(saad, 'homework/hw1/submissions/stu_saad'), { state: 'complete', completedAt: '2026-11-02T00:00:00.000Z' })
    batch.update(doc(saad, 'homework/hw1'), { pendingCount: 0, completeCount: 1 })
    await assertSucceeds(batch.commit())
    await assertFails(updateDoc(doc(saad, 'homework/hw1'), { pendingCount: 0, completeCount: 9 }))
  })

  it('lets a teacher create homework, its photo, and submissions in one batch', async () => {
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    const photo = `data:image/png;base64,${'B'.repeat(40)}`
    const batch = writeBatch(tahira)
    batch.set(doc(tahira, 'homework/hw_photo'), {
      schoolId: 'oakridge', classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Photo task',
      instructions: 'Upload the notebook page after you finish.', dueAt: '2026-12-04T00:00:00.000Z', hasImage: true,
      pendingCount: 1, completeCount: 0, flaggedCount: 0, createdAt: '2026-12-02T00:00:00.000Z',
    })
    batch.set(doc(tahira, 'homework/hw_photo/media/main'), { imageDataUrl: photo })
    batch.set(doc(tahira, 'homework/hw_photo/submissions/stu_saad'), { state: 'pending', completedAt: null, flagReason: null })
    await assertSucceeds(batch.commit())
    const stranger = env.authenticatedContext('teacher_omar').firestore()
    const denied = writeBatch(stranger)
    denied.set(doc(stranger, 'homework/hw_other'), {
      schoolId: 'oakridge', classId: 'class_5b', teacherId: 'teacher_omar', subject: 'Mathematics', title: 'Wrong class',
      instructions: 'This class is not yours to post.', dueAt: '2026-12-04T00:00:00.000Z', hasImage: true,
      pendingCount: 0, completeCount: 0, flaggedCount: 0, createdAt: '2026-12-02T00:00:00.000Z',
    })
    denied.set(doc(stranger, 'homework/hw_other/media/main'), { imageDataUrl: photo })
    await assertFails(denied.commit())
  })

  it('lets staff read only their own summary documents', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore()
      await setDoc(doc(database, 'schoolSummary/oakridge'), {
        schoolId: 'oakridge', studentCount: 1, classCount: 2, guardianCount: 1,
        homeworkComplete: 0, homeworkTotal: 0, pendingMeetings: 0, meetings: {}, announcements: {},
        classes: {
          class_5b: { name: 'Grade 5-B', today: { present: 0, late: 0, absent: 0, excused: 0 }, history: {} },
          class_7a: { name: 'Grade 7-A', today: { present: 0, late: 0, absent: 0, excused: 0 }, history: {} },
        },
      })
      await setDoc(doc(database, 'classSummary/class_5b'), { schoolId: 'oakridge', classId: 'class_5b', name: 'Grade 5-B', room: '104', code: '5-B', marked: false, roster: [], homework: {}, notes: [] })
      await setDoc(doc(database, 'classSummary/class_7a'), { schoolId: 'oakridge', classId: 'class_7a', name: 'Grade 7-A', room: '201', code: '7-A', marked: false, roster: [], homework: {}, notes: [] })
    })
    const tahira = env.authenticatedContext('teacher_tahira').firestore()
    const saad = env.authenticatedContext('student_saad').firestore()
    await assertSucceeds(getDoc(doc(tahira, 'classSummary/class_5b')))
    await assertFails(getDoc(doc(tahira, 'classSummary/class_7a')))
    await assertFails(getDoc(doc(saad, 'schoolSummary/oakridge')))
    await assertSucceeds(updateDoc(doc(tahira, 'schoolSummary/oakridge'), { 'classes.class_5b.today': { present: 1, late: 0, absent: 0, excused: 0 } }))
    await assertFails(updateDoc(doc(tahira, 'schoolSummary/oakridge'), { 'classes.class_7a.today': { present: 9, late: 0, absent: 0, excused: 0 } }))
  })

  it('lets a student bump summary counters only while completing their own work', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore()
      await setDoc(doc(database, 'homework/hw1/submissions/stu_saad'), { state: 'pending', completedAt: null, flagReason: null })
      await updateDoc(doc(database, 'homework/hw1'), { pendingCount: 1, completeCount: 0 })
      await setDoc(doc(database, 'classSummary/class_5b'), {
        schoolId: 'oakridge', classId: 'class_5b', name: 'Grade 5-B',
        homework: { hw1: { title: 'Fractions', completeCount: 0, pendingCount: 1, flaggedCount: 0 } },
      })
      await setDoc(doc(database, 'schoolSummary/oakridge'), {
        schoolId: 'oakridge', homeworkComplete: 0, homeworkTotal: 1, classes: {}, meetings: {}, announcements: {},
      })
    })
    const saad = env.authenticatedContext('student_saad').firestore()
    const forged = writeBatch(saad)
    forged.update(doc(saad, 'classSummary/class_5b'), { 'homework.hw1.completeCount': 1, 'homework.hw1.pendingCount': 0, progressHomeworkId: 'hw1' })
    forged.update(doc(saad, 'schoolSummary/oakridge'), { homeworkComplete: 1, updatedAt: '2026-12-02T00:00:00.000Z', lastCompletion: { homeworkId: 'hw1', studentId: 'stu_saad' } })
    await assertFails(forged.commit())
    const batch = writeBatch(saad)
    batch.update(doc(saad, 'homework/hw1/submissions/stu_saad'), { state: 'complete', completedAt: '2026-12-02T00:00:00.000Z' })
    batch.update(doc(saad, 'homework/hw1'), { pendingCount: 0, completeCount: 1 })
    batch.update(doc(saad, 'classSummary/class_5b'), { 'homework.hw1.completeCount': 1, 'homework.hw1.pendingCount': 0, progressHomeworkId: 'hw1' })
    batch.update(doc(saad, 'schoolSummary/oakridge'), { homeworkComplete: 1, updatedAt: '2026-12-02T00:00:00.000Z', lastCompletion: { homeworkId: 'hw1', studentId: 'stu_saad' } })
    await assertSucceeds(batch.commit())
  })

  it('runs the teacher, student, and parent write functions without reading schoolSummary', async () => {
    const photo = `data:image/png;base64,${'B'.repeat(40)}`
    await env.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore()
      await setDoc(doc(database, 'schoolSummary/oakridge'), {
        schoolId: 'oakridge', studentCount: 1, classCount: 1, guardianCount: 1,
        homeworkComplete: 0, homeworkTotal: 1, pendingMeetings: 0, meetings: {}, announcements: {},
        classes: { class_5b: { name: 'Grade 5-B', today: { present: 0, late: 0, absent: 0, excused: 0 }, history: {} } },
      })
      await setDoc(doc(database, 'classSummary/class_5b'), {
        schoolId: 'oakridge', classId: 'class_5b', name: 'Grade 5-B', room: '104', code: '5-B', marked: false, roster: [], homework: {}, notes: [],
      })
      await setDoc(doc(database, 'homework/hw_done'), {
        schoolId: 'oakridge', classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Done check',
        instructions: 'Finish the set.', dueAt: '2026-12-04T00:00:00.000Z', hasImage: false, pendingCount: 1, completeCount: 0, flaggedCount: 0, createdAt: '2026-12-02T00:00:00.000Z',
      })
      await setDoc(doc(database, 'homework/hw_done/submissions/stu_saad'), { state: 'pending', completedAt: null, flagReason: null })
      await setDoc(doc(database, 'diaryCards/hw_done_stu_saad'), {
        schoolId: 'oakridge', homeworkId: 'hw_done', studentId: 'stu_saad', classId: 'class_5b', title: 'Done check', subject: 'Mathematics', dueAt: '2026-12-04T00:00:00.000Z', state: 'pending', parentUids: ['parent_ayesha'],
      })
      await updateDoc(doc(database, 'classSummary/class_5b'), { homework: { hw_done: { title: 'Done check', subject: 'Mathematics', dueAt: '2026-12-04T00:00:00.000Z', completeCount: 0, pendingCount: 1, flaggedCount: 0 } } })
      await setDoc(doc(database, 'announcements/circ1'), {
        schoolId: 'oakridge', scope: 'school', classId: null, title: 'Sports day', body: 'Wear house colours.', requiresAck: true,
        authorId: 'teacher_tahira', signedCount: 0, audienceCount: 1, createdAt: '2026-12-01T00:00:00.000Z',
      })
    })
    const tahira = env.authenticatedContext('teacher_tahira').firestore() as unknown as Firestore
    await assertFails(getDoc(doc(tahira, 'schoolSummary/oakridge')))
    const posted = await createHomework({
      classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Nightly sums',
      instructions: 'Show every step in the notebook.', dueAt: '2026-12-20T16:00:00.000Z', studentIds: ['stu_saad'],
      roster: [{ id: 'stu_saad', parentUids: ['parent_ayesha'] }],
    }, tahira)
    const withPhoto = await createHomework({
      classId: 'class_5b', teacherId: 'teacher_tahira', subject: 'Mathematics', title: 'Photo sums',
      instructions: 'Photograph the notebook page.', dueAt: '2026-12-20T16:00:00.000Z', studentIds: ['stu_saad'],
      roster: [{ id: 'stu_saad', parentUids: ['parent_ayesha'] }], imageDataUrl: photo,
    }, tahira)
    await saveAttendance({
      classId: 'class_5b', date: '2026-12-02', actorId: 'teacher_tahira', previous: {},
      marks: { stu_saad: { status: 'present', note: '' } },
      students: [{ id: 'stu_saad', fullName: 'Saad Khan', parentUids: ['parent_ayesha'] }],
    }, tahira)
    const saad = env.authenticatedContext('student_saad').firestore() as unknown as Firestore
    await completeHomework('hw_done', 'stu_saad', saad)
    const ayesha = env.authenticatedContext('parent_ayesha').firestore() as unknown as Firestore
    await acknowledge({ announcementId: 'circ1', uid: 'parent_ayesha', studentId: 'stu_saad', signature: 'Ayesha Siddiqui' }, ayesha)
    await env.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore()
      const homework = await getDoc(doc(database, 'homework', posted))
      const media = await getDoc(doc(database, 'homework', withPhoto, 'media', 'main'))
      const roll = await getDoc(doc(database, 'attendance/2026-12-02_class_5b'))
      const submission = await getDoc(doc(database, 'homework/hw_done/submissions/stu_saad'))
      const summary = await getDoc(doc(database, 'schoolSummary/oakridge'))
      const receipt = await getDoc(doc(database, 'announcements/circ1/reads/parent_ayesha'))
      const card = await getDoc(doc(database, `diaryCards/${posted}_stu_saad`))
      if (!homework.exists() || !card.exists()) throw new Error('homework post did not land')
      if (media.data()?.imageDataUrl !== photo) throw new Error('photo was not stored')
      if (roll.data()?.marks?.stu_saad?.status !== 'present') throw new Error('attendance was not saved')
      if (submission.data()?.state !== 'complete') throw new Error('student complete did not land')
      if (summary.data()?.homeworkTotal !== 3 || summary.data()?.homeworkComplete !== 1) throw new Error(`summary counts ${summary.data()?.homeworkTotal}/${summary.data()?.homeworkComplete}`)
      if (!receipt.exists() || receipt.data()?.signature !== 'Ayesha Siddiqui') throw new Error('parent signature was not stored')
    })
  })

  it('lets a parent notify the teacher who scheduled their meeting', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'meetings/meet_tahira'), {
        schoolId: 'oakridge', classId: 'class_5b', title: 'Check-in', studentId: 'stu_saad',
        parentId: 'parent_ayesha', teacherId: 'teacher_tahira', scheduledBy: 'teacher_tahira',
        startsAt: '2026-12-04T10:00:00.000Z', endsAt: '2026-12-04T10:20:00.000Z',
        location: 'Room 104', agenda: 'A short check-in.', response: 'pending', updatedAt: '2026-12-02T00:00:00.000Z',
      })
    })
    const ayesha = env.authenticatedContext('parent_ayesha').firestore()
    const notice = {
      schoolId: 'oakridge', uid: 'teacher_tahira', meetingId: 'meet_tahira', classId: 'class_5b',
      priority: 'action', title: 'Meeting accepted',
      body: 'A parent accepted a meeting. In-app only. No email, SMS, or WhatsApp was sent.',
      href: '/meetings', readAt: null, deliveryLabel: 'In-app only. No email, SMS, or WhatsApp was sent.',
      createdAt: '2026-12-02T00:00:00.000Z',
    }
    await assertSucceeds(setDoc(doc(ayesha, 'notifications/meet_reply'), notice))
    await assertFails(setDoc(doc(ayesha, 'notifications/meet_wrong'), { ...notice, uid: 'teacher_omar' }))
  })
})
