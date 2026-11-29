import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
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
    await assertSucceeds(setDoc(doc(admin, 'attendance/import_class_5b'), attendance('class_5b', { importBatch: true })))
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
