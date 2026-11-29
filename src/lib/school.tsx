import { collection, doc, getDoc, getDocs, onSnapshot, query, where } from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { db } from './firebase'
import { diaryDay } from '../seed/bundle'
import { useSession } from './session'
import type {
  AnnouncementDoc,
  AttendanceDoc,
  AuditDoc,
  ClassDoc,
  MarkDoc,
  HomeworkDoc,
  KudosDoc,
  MeetingDoc,
  NoteDoc,
  NoticeDoc,
  ReadDoc,
  StudentDoc,
  SubmissionDoc,
  UserProfile,
} from './types'
import { SCHOOL_ID } from './types'

type WithId<T> = T & { id: string }

interface SchoolValue {
  loading: boolean
  error: string
  today: string
  classes: WithId<ClassDoc>[]
  students: WithId<StudentDoc>[]
  attendance: WithId<AttendanceDoc>[]
  marks: WithId<MarkDoc>[]
  homework: WithId<HomeworkDoc>[]
  submissions: SubmissionDoc[]
  notes: WithId<NoteDoc>[]
  kudos: WithId<KudosDoc>[]
  announcements: WithId<AnnouncementDoc>[]
  reads: ReadDoc[]
  meetings: WithId<MeetingDoc>[]
  notifications: WithId<NoticeDoc>[]
  users: WithId<UserProfile>[]
  auditLogs: WithId<AuditDoc>[]
  refresh: () => void
  insertHomework: (item: WithId<HomeworkDoc>, rows: SubmissionDoc[]) => void
}

const SchoolContext = createContext<SchoolValue | null>(null)

async function mapped<T>(path: string, field: string, value: string): Promise<(T & { id: string })[]> {
  const snap = await getDocs(query(collection(db, path), where(field, '==', value)))
  return snap.docs.map((item) => ({ id: item.id, ...(item.data() as T) }))
}

export function SchoolProvider({ children }: { children: ReactNode }) {
  const { profile, uid } = useSession()
  const [tick, setTick] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<Omit<SchoolValue, 'loading' | 'error' | 'refresh' | 'today' | 'insertHomework'> | null>(null)
  const loaded = useRef(false)
  const [notifications, setNotifications] = useState<WithId<NoticeDoc>[]>([])
  const today = diaryDay()

  useEffect(() => {
    if (!uid) return
    return onSnapshot(query(collection(db, 'notifications'), where('uid', '==', uid)), (snap) => {
      setNotifications(snap.docs.map((item) => ({ id: item.id, ...(item.data() as NoticeDoc) })))
    })
  }, [uid])

  useEffect(() => {
    if (!profile || !uid) return
    let cancel = false
    if (!loaded.current) setLoading(true)
    setError('')
    ;(async () => {
      const classIds = profile.role === 'parent' ? profile.childClassIds : profile.classIds
      const classes = profile.role === 'principal' || profile.role === 'admin'
        ? await mapped<ClassDoc>('classes', 'schoolId', SCHOOL_ID)
        : (await Promise.all(classIds.map(async (id) => {
          const snap = await getDoc(doc(db, 'classes', id))
          return snap.exists() ? { id, ...(snap.data() as ClassDoc) } : null
        }))).filter((item): item is WithId<ClassDoc> => Boolean(item))

      const students = profile.role === 'principal' || profile.role === 'admin'
        ? await mapped<StudentDoc>('students', 'schoolId', SCHOOL_ID)
        : profile.role === 'parent'
          ? (await Promise.all(profile.childIds.map(async (id) => {
            const snap = await getDoc(doc(db, 'students', id))
            return snap.exists() ? { id, ...(snap.data() as StudentDoc) } : null
          }))).filter((item): item is WithId<StudentDoc> => Boolean(item))
          : profile.role === 'student'
            ? await (async () => {
              const snap = await getDoc(doc(db, 'students', profile.studentId ?? 'missing'))
              return snap.exists() ? [{ id: snap.id, ...(snap.data() as StudentDoc) }] : []
            })()
            : (await Promise.all(classIds.map((id) => mapped<StudentDoc>('students', 'classId', id)))).flat()

      const ownIds = profile.role === 'student' ? [profile.studentId ?? ''] : profile.role === 'parent' ? profile.childIds : []
      const family = profile.role === 'student' || profile.role === 'parent'
      const attendance = family
        ? []
        : profile.role === 'principal' || profile.role === 'admin'
          ? await mapped<AttendanceDoc>('attendance', 'schoolId', SCHOOL_ID)
          : (await Promise.all(classIds.map((id) => mapped<AttendanceDoc>('attendance', 'classId', id)))).flat()
      const marks = family
        ? (await Promise.all(ownIds.filter(Boolean).map((id) => mapped<MarkDoc>('marks', 'studentId', id)))).flat()
        : []
      const auditLogs = profile.role === 'admin' || profile.role === 'principal'
        ? await mapped<AuditDoc>('auditLogs', 'schoolId', SCHOOL_ID)
        : []

      const homework = profile.role === 'principal' || profile.role === 'admin'
        ? await mapped<HomeworkDoc>('homework', 'schoolId', SCHOOL_ID)
        : (await Promise.all(classIds.map((id) => mapped<HomeworkDoc>('homework', 'classId', id)))).flat()

      const submissions = (await Promise.all(homework.map(async (item) => {
        if (ownIds.length) {
          const rows = await Promise.all(ownIds.map(async (studentId) => {
            const snap = await getDoc(doc(db, 'homework', item.id, 'submissions', studentId))
            return snap.exists() ? [{ homeworkId: item.id, studentId, ...(snap.data() as Omit<SubmissionDoc, 'homeworkId' | 'studentId'>) }] : []
          }))
          return rows.flat()
        }
        const snap = await getDocs(collection(db, 'homework', item.id, 'submissions'))
        return snap.docs.map((row) => ({ homeworkId: item.id, studentId: row.id, ...(row.data() as Omit<SubmissionDoc, 'homeworkId' | 'studentId'>) }))
      }))).flat()

      const notes = profile.role === 'student'
        ? await mapped<NoteDoc>('notes', 'studentId', profile.studentId ?? '')
        : profile.role === 'parent'
          ? (await Promise.all(profile.childIds.map((id) => mapped<NoteDoc>('notes', 'studentId', id)))).flat()
          : profile.role === 'teacher'
            ? (await Promise.all(classIds.map((id) => mapped<NoteDoc>('notes', 'classId', id)))).flat()
            : await mapped<NoteDoc>('notes', 'schoolId', SCHOOL_ID)

      const kudos = profile.role === 'student'
        ? await mapped<KudosDoc>('kudos', 'studentId', profile.studentId ?? '')
        : profile.role === 'parent'
          ? (await Promise.all(profile.childIds.map((id) => mapped<KudosDoc>('kudos', 'studentId', id)))).flat()
          : profile.role === 'teacher'
            ? (await Promise.all(classIds.map((id) => mapped<KudosDoc>('kudos', 'classId', id)))).flat()
            : await mapped<KudosDoc>('kudos', 'schoolId', SCHOOL_ID)

      const announcements = profile.role === 'principal' || profile.role === 'admin'
        ? await mapped<AnnouncementDoc>('announcements', 'schoolId', SCHOOL_ID)
        : [
          ...(await mapped<AnnouncementDoc>('announcements', 'scope', 'school')),
          ...(await Promise.all(classIds.map((id) => mapped<AnnouncementDoc>('announcements', 'classId', id)))).flat(),
        ]
      const reads = (await Promise.all(announcements.map(async (item) => {
        if (profile.role === 'principal' || profile.role === 'admin') {
          const snap = await getDocs(collection(db, 'announcements', item.id, 'reads'))
          return snap.docs.map((row) => ({ announcementId: item.id, uid: row.id, ...(row.data() as Omit<ReadDoc, 'announcementId' | 'uid'>) }))
        }
        const snap = await getDoc(doc(db, 'announcements', item.id, 'reads', uid))
        return snap.exists() ? [{ announcementId: item.id, uid, ...(snap.data() as Omit<ReadDoc, 'announcementId' | 'uid'>) }] : []
      }))).flat()

      const meetings = profile.role === 'parent'
        ? await mapped<MeetingDoc>('meetings', 'parentId', uid)
        : profile.role === 'teacher'
          ? await mapped<MeetingDoc>('meetings', 'teacherId', uid)
          : profile.role === 'student'
            ? await mapped<MeetingDoc>('meetings', 'studentId', profile.studentId ?? '')
            : await mapped<MeetingDoc>('meetings', 'schoolId', SCHOOL_ID)

      const users = profile.role === 'admin' || profile.role === 'principal'
        ? await mapped<UserProfile>('users', 'schoolId', SCHOOL_ID)
        : []

      if (!cancel) {
        setData({ classes, students, attendance, marks, homework, submissions, notes, kudos, announcements, reads, meetings, notifications: [], users, auditLogs })
        loaded.current = true
        setLoading(false)
      }
    })().catch((reason: unknown) => {
      if (!cancel) {
        setError(reason instanceof Error ? reason.message : 'The diary could not be loaded.')
        setLoading(false)
      }
    })
    return () => { cancel = true }
  }, [profile, uid, tick])

  const insertHomework = useCallback((item: WithId<HomeworkDoc>, rows: SubmissionDoc[]) => {
    setData((current) => current ? {
      ...current,
      homework: [item, ...current.homework.filter((row) => row.id !== item.id)],
      submissions: [...rows, ...current.submissions.filter((row) => row.homeworkId !== item.id)],
    } : current)
  }, [])

  const value = useMemo<SchoolValue>(() => ({
    loading,
    error,
    today,
    classes: data?.classes ?? [],
    students: data?.students ?? [],
    attendance: data?.attendance ?? [],
    marks: data?.marks ?? [],
    homework: data?.homework ?? [],
    submissions: data?.submissions ?? [],
    notes: data?.notes ?? [],
    kudos: data?.kudos ?? [],
    announcements: data?.announcements ?? [],
    reads: data?.reads ?? [],
    meetings: data?.meetings ?? [],
    notifications,
    users: data?.users ?? [],
    auditLogs: data?.auditLogs ?? [],
    refresh: () => setTick((value) => value + 1),
    insertHomework,
  }), [loading, error, today, data, notifications, insertHomework])

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
}

export function useSchool() {
  const value = useContext(SchoolContext)
  if (!value) throw new Error('School missing')
  return value
}
