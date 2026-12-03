import { collection, doc, documentId, getDoc, getDocs, limit, orderBy, query, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { db } from './firebase'
import { noteSdkDelivered, subscribePrime, type PrimeSnapshot } from './prime'
import { diaryDay } from '../seed/bundle'
import { useSession } from './session'
import type {
  AnnouncementDoc,
  AttendanceDoc,
  AuditDoc,
  ClassDoc,
  HomeworkDoc,
  KudosDoc,
  MarkDoc,
  MeetingDoc,
  NoteDoc,
  NoticeDoc,
  ReadDoc,
  Role,
  SchoolDoc,
  StudentDoc,
  SubmissionDoc,
  UserProfile,
} from './types'
import { SCHOOL_ID } from './types'
import { readDiaryCache, writeDiaryCache } from './snapshot'

type WithId<T> = T & { id: string }

interface FamilyBrief {
  schoolId: string
  studentId: string
  fullName: string
  classId: string
  className: string
  room?: string
  parentUids: string[]
  todayStatus: string | null
  noteBody: string | null
  noteAt: string | null
  kudosCount: number
  kudosCategory: KudosDoc['category'] | null
  kudosLabel: string | null
}

interface DiaryCard {
  schoolId: string
  homeworkId: string
  studentId: string
  classId: string
  title: string
  subject: string
  dueAt: string
  state: SubmissionDoc['state']
  hasImage?: boolean
  parentUids: string[]
}

export interface SchoolStats {
  students: number
  guardians: number
  people: number
  inactive: number
}

export interface SchoolData {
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
  users: WithId<UserProfile>[]
  auditLogs: WithId<AuditDoc>[]
  stats: SchoolStats
}

interface SchoolValue extends SchoolData {
  loading: boolean
  refreshing: boolean
  error: string
  today: string
  notifications: WithId<NoticeDoc>[]
  sliceErrors: string[]
  hasMoreUsers: boolean
  refresh: () => void
  loadMoreUsers: () => Promise<void>
  ensureStudents: () => void
  insertHomework: (item: WithId<HomeworkDoc>, rows: SubmissionDoc[]) => void
  patchSubmission: (row: SubmissionDoc) => void
}

const SchoolContext = createContext<SchoolValue | null>(null)
const EMPTY: SchoolData = {
  classes: [], students: [], attendance: [], marks: [], homework: [], submissions: [],
  notes: [], kudos: [], announcements: [], reads: [], meetings: [], users: [], auditLogs: [],
  stats: { students: 0, guardians: 0, people: 0, inactive: 0 },
}
const PAGE = 25

function screenOf(path: string) {
  if (path.startsWith('/homework/')) return 'homework-detail'
  if (path.startsWith('/homework')) return 'homework'
  if (path.startsWith('/attendance')) return 'attendance'
  if (path.startsWith('/notes')) return 'notes'
  if (path.startsWith('/circulars')) return 'circulars'
  if (path.startsWith('/meetings')) return 'meetings'
  if (path.startsWith('/admin')) return 'admin'
  if (path.startsWith('/import')) return 'import'
  if (path.startsWith('/notifications')) return 'inbox'
  return 'today'
}

function slicesFor(path: string, role: Role) {
  const screen = screenOf(path)
  if (screen === 'inbox') return [] as const
  if (screen === 'import') return ['classes', 'students'] as const
  if (screen === 'admin') return ['users', 'students', 'classes', 'audit', 'meta'] as const
  if (screen === 'notes') return ['notes', 'kudos', 'students', 'classes'] as const
  if (screen === 'circulars') return ['announcements', 'reads', 'classes', 'users', 'students'] as const
  if (screen === 'meetings') return ['meetings', 'students', 'classes', 'users'] as const
  if (screen === 'attendance') return role === 'parent' || role === 'student' ? ['marks', 'students', 'classes'] as const : ['attendance', 'students', 'classes'] as const
  if (screen === 'homework' || screen === 'homework-detail') {
    return role === 'teacher' || role === 'principal' || role === 'admin'
      ? ['homework', 'submissions', 'students', 'classes', 'media'] as const
      : ['homework', 'submissions', 'students', 'classes', 'media'] as const
  }
  if (role === 'principal' && screen === 'today') return ['schoolSummary'] as const
  if (role === 'principal') return ['classes', 'attendance', 'homework', 'meetings', 'announcements', 'meta'] as const
  if (role === 'admin') return ['classes', 'meta'] as const
  if (role === 'teacher' && screen === 'today') return ['classSummary'] as const
  if (role === 'teacher') return ['classes', 'students', 'attendance', 'homework'] as const
  if (role === 'parent' && (screen === 'today')) return ['dashboard'] as const
  if (role === 'parent') return ['students', 'classes', 'marks', 'homework', 'submissions', 'notes', 'kudos', 'meetings', 'announcements'] as const
  if (screen === 'today') return ['dashboard'] as const
  return ['students', 'classes', 'homework', 'submissions', 'notes', 'kudos'] as const
}

function daysBefore(iso: string, days: number) {
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

interface SchoolClassPulse {
  name: string
  today: { present: number; late: number; absent: number; excused: number }
  history: Record<string, { present: number; late: number; absent: number; excused: number }>
}

interface SchoolSummaryDoc {
  studentCount: number
  classCount: number
  guardianCount: number
  homeworkComplete: number
  homeworkTotal: number
  pendingMeetings: number
  meetings: Record<string, { id: string; title: string; response: string }> | { id: string; title: string; response: string }[]
  announcements: Record<string, { id: string; title: string; signedCount: number; audienceCount: number }> | { id: string; title: string; signedCount: number; audienceCount: number }[]
  classes: Record<string, SchoolClassPulse>
}

interface ClassSummaryDoc {
  name: string
  room: string
  code: string
  marked: boolean
  roster: { id: string; fullName: string }[]
  homework: Record<string, { title: string; subject: string; dueAt: string; completeCount: number; pendingCount: number; flaggedCount: number }> | { id: string; title: string; subject: string; dueAt: string; completeCount: number; pendingCount: number; flaggedCount: number }[]
  notes: { id: string; body: string; createdAt: string }[]
  recentNotes?: Record<string, { id: string; body: string; createdAt: string }>
}

function fakeMarks(counts: { present: number; late: number; absent: number; excused: number }): AttendanceDoc['marks'] {
  const marks: AttendanceDoc['marks'] = {}
  const add = (status: AttendanceDoc['marks'][string]['status'], count: number) => {
    for (let index = 0; index < count; index += 1) marks[`${status}-${index}`] = { status, note: '' }
  }
  add('present', counts.present)
  add('late', counts.late)
  add('absent', counts.absent)
  add('excused', counts.excused)
  return marks
}

function paintPrime(snap: PrimeSnapshot, today: string): Partial<SchoolData> | null {
  const role = snap.profile.role
  if (role === 'principal' && snap.summary) {
    const summary = snap.summary as unknown as SchoolSummaryDoc
    const rooms = Object.entries(summary.classes ?? {})
    const meetingRows = Array.isArray(summary.meetings) ? summary.meetings : Object.values(summary.meetings ?? {})
    const announcementRows = Array.isArray(summary.announcements) ? summary.announcements : Object.values(summary.announcements ?? {})
    return {
      stats: { students: summary.studentCount, guardians: summary.guardianCount, people: summary.studentCount + summary.guardianCount, inactive: 0 },
      classes: rooms.map(([id, room]) => ({
        id, schoolId: SCHOOL_ID, code: room.name, name: room.name, grade: '', section: '', room: '',
        leadTeacherId: '', teacherIds: [], studentCount: room.today.present + room.today.late + room.today.absent + room.today.excused,
      })).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
      attendance: rooms.flatMap(([id, room]) => Object.entries(room.history ?? {}).map(([date, counts]) => ({
        id: `${date}_${id}`, schoolId: SCHOOL_ID, classId: id, date, recordedBy: '', marks: fakeMarks(counts),
      }))),
      homework: [{
        id: 'summary-homework', schoolId: SCHOOL_ID, classId: '', teacherId: '', subject: 'Summary', title: 'Summary',
        instructions: '', dueAt: today, createdAt: today,
        completeCount: summary.homeworkComplete, pendingCount: Math.max(0, summary.homeworkTotal - summary.homeworkComplete), flaggedCount: 0,
      }],
      meetings: meetingRows.map((meeting) => ({
        id: meeting.id, schoolId: SCHOOL_ID, classId: '', title: meeting.title, studentId: '', parentId: '', teacherId: '',
        scheduledBy: '', startsAt: today, endsAt: today, location: '', agenda: '', response: meeting.response as 'pending', updatedAt: today,
      })),
      announcements: announcementRows.map((item) => ({
        id: item.id, schoolId: SCHOOL_ID, scope: 'school' as const, classId: null, title: item.title, body: '',
        requiresAck: true, authorId: '', signedCount: item.signedCount, audienceCount: item.audienceCount, createdAt: today,
      })),
    }
  }
  if (role === 'teacher' && snap.summary) {
    const classId = snap.profile.classIds[0] ?? ''
    const board = snap.summary as unknown as ClassSummaryDoc
    const homeworkItems = Array.isArray(board.homework) ? board.homework : Object.entries(board.homework ?? {}).map(([id, item]) => ({ id, ...item }))
    const recent = board.recentNotes ? Object.values(board.recentNotes) : board.notes ?? []
    return {
      classes: [{ id: classId, schoolId: SCHOOL_ID, code: board.code, name: board.name, grade: '', section: '', room: board.room, leadTeacherId: '', teacherIds: [] }],
      students: (board.roster ?? []).map((student) => ({ id: student.id, schoolId: SCHOOL_ID, studentCode: student.id, fullName: student.fullName, classId, rollNo: 0, parentUids: [], userId: null })),
      attendance: board.marked ? [{ id: `${today}_${classId}`, schoolId: SCHOOL_ID, classId, date: today, marks: {}, recordedBy: '' }] : [],
      homework: homeworkItems.map((item) => ({
        id: item.id, schoolId: SCHOOL_ID, classId, teacherId: '', subject: item.subject, title: item.title,
        instructions: '', dueAt: item.dueAt, createdAt: item.dueAt,
        completeCount: item.completeCount, pendingCount: item.pendingCount, flaggedCount: item.flaggedCount,
      })),
      notes: recent.map((note) => ({ id: note.id, schoolId: SCHOOL_ID, studentId: '', classId, teacherId: '', subject: 'General', body: note.body, createdAt: note.createdAt })),
    }
  }
  if (role === 'admin' && snap.summary) {
    const school = snap.summary as { studentCount?: number; guardianCount?: number; peopleCount?: number; inactiveCount?: number }
    return { stats: { students: school.studentCount ?? 0, guardians: school.guardianCount ?? 0, people: school.peopleCount ?? 0, inactive: school.inactiveCount ?? 0 } }
  }
  if ((role === 'student' || role === 'parent') && (snap.briefs.length || snap.cards.length)) {
    const briefs = snap.briefs as unknown as (FamilyBrief & { id: string })[]
    const cards = snap.cards as unknown as (DiaryCard & { id: string })[]
    return {
      students: briefs.map((brief) => ({
        id: brief.studentId, schoolId: brief.schoolId, studentCode: brief.studentId, fullName: brief.fullName,
        classId: brief.classId, rollNo: 0, parentUids: brief.parentUids, userId: null,
      })),
      classes: [...new Map(briefs.map((brief) => [brief.classId, {
        id: brief.classId, schoolId: brief.schoolId, code: brief.className, name: brief.className, grade: '', section: '',
        room: brief.room ?? '', leadTeacherId: '', teacherIds: [],
      }])).values()],
      notes: briefs.filter((brief) => brief.noteBody).map((brief) => ({
        id: `brief-${brief.studentId}`, schoolId: brief.schoolId, studentId: brief.studentId, classId: brief.classId,
        teacherId: '', subject: 'General', body: brief.noteBody ?? '', createdAt: brief.noteAt ?? '',
      })),
      homework: cards.map((card) => ({
        id: card.homeworkId, schoolId: card.schoolId, classId: card.classId, teacherId: '', subject: card.subject,
        title: card.title, instructions: '', dueAt: card.dueAt, hasImage: card.hasImage, createdAt: card.dueAt,
      })),
      submissions: cards.map((card) => ({
        homeworkId: card.homeworkId, studentId: card.studentId, state: card.state, completedAt: card.state === 'complete' ? card.dueAt : null, flagReason: null,
      })),
    }
  }
  return null
}

function rows<T>(snap: { docs: { id: string; data: () => unknown }[] }): WithId<T>[] {
  return snap.docs.map((item) => ({ id: item.id, ...(item.data() as T) }))
}

export function SchoolProvider({ children }: { children: ReactNode }) {
  const { profile, uid, user } = useSession()
  const location = useLocation()
  const [tick, setTick] = useState(0)
  const [wantStudents, setWantStudents] = useState(false)
  const [loading, setLoading] = useState(() => !readDiaryCache(uid))
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<SchoolData>(() => readDiaryCache(uid) ?? EMPTY)
  const [notifications, setNotifications] = useState<WithId<NoticeDoc>[]>([])
  const [hasMoreUsers, setHasMoreUsers] = useState(false)
  const [sliceErrors, setSliceErrors] = useState<string[]>([])
  const userCursor = useRef<QueryDocumentSnapshot | null>(null)
  const painted = useRef(Boolean(readDiaryCache(uid)))
  const today = diaryDay()

  useEffect(() => {
    if (!uid || !profile) return
    return subscribePrime((snap) => {
      if (!snap || snap.uid !== uid) return
      const patch = paintPrime(snap, today)
      if (!patch) return
      setData((current) => ({ ...current, ...patch }))
      painted.current = true
      setLoading(false)
      setRefreshing(false)
    })
  }, [uid, profile, today])

  useEffect(() => {
    if (!uid) return
    let unsub = () => {}
    void import('firebase/firestore').then(({ onSnapshot, query: build, collection: col, where: by }) => {
      unsub = onSnapshot(build(col(db, 'notifications'), by('uid', '==', uid)), (snap) => {
        setNotifications(snap.docs.map((item) => ({ id: item.id, ...(item.data() as NoticeDoc) })))
      })
    })
    return () => unsub()
  }, [uid])

  useEffect(() => {
    if (!profile || !uid || !user) return
    let cancel = false
    const role = profile.role
    const path = location.pathname
    const need = new Set<string>(slicesFor(path, role))
    if (wantStudents) need.add('students')
    const classIds = role === 'parent' ? profile.childClassIds : profile.classIds
    const ownIds = role === 'student' ? [profile.studentId ?? ''].filter(Boolean) : role === 'parent' ? profile.childIds : []
    const wide = path.startsWith('/homework') || path.startsWith('/attendance') || path.startsWith('/notes') || path.startsWith('/admin') || path.startsWith('/meetings') || path.startsWith('/import') || path.startsWith('/circulars')
    const homeworkLimit = role === 'principal' || role === 'admin' || path.startsWith('/homework') ? 24 : 8
    const listLimit = wide ? 40 : 8
    const cutoff = daysBefore(today, path.startsWith('/attendance') ? 21 : 16)
    if (!painted.current) setLoading(true)
    if (painted.current) setRefreshing(true)
    setError('')

    const run = async () => {
      const partial: Partial<SchoolData> = {}
      const jobs: Promise<void>[] = []

      if (need.has('schoolSummary')) jobs.push((async () => {
        const snap = await getDoc(doc(db, 'schoolSummary', SCHOOL_ID))
        if (!snap.exists()) throw new Error('School summary is not ready.')
        const summary = snap.data() as SchoolSummaryDoc
        const rooms = Object.entries(summary.classes ?? {})
        partial.stats = {
          students: summary.studentCount, guardians: summary.guardianCount,
          people: summary.studentCount + summary.guardianCount, inactive: 0,
        }
        partial.classes = rooms.map(([id, room]) => ({
          id, schoolId: SCHOOL_ID, code: room.name, name: room.name, grade: '', section: '', room: '',
          leadTeacherId: '', teacherIds: [], studentCount: room.today.present + room.today.late + room.today.absent + room.today.excused,
        })).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
        partial.attendance = rooms.flatMap(([id, room]) => Object.entries(room.history ?? {}).map(([date, counts]) => ({
          id: `${date}_${id}`, schoolId: SCHOOL_ID, classId: id, date, recordedBy: '',
          marks: fakeMarks(counts),
        })))
        partial.homework = [{
          id: 'summary-homework', schoolId: SCHOOL_ID, classId: '', teacherId: '', subject: 'Summary', title: 'Summary',
          instructions: '', dueAt: today, createdAt: today,
          completeCount: summary.homeworkComplete, pendingCount: Math.max(0, summary.homeworkTotal - summary.homeworkComplete), flaggedCount: 0,
        }]
        const meetingRows = Array.isArray(summary.meetings) ? summary.meetings : Object.values(summary.meetings)
        const announcementRows = Array.isArray(summary.announcements) ? summary.announcements : Object.values(summary.announcements)
        partial.meetings = meetingRows.map((meeting) => ({
          id: meeting.id, schoolId: SCHOOL_ID, classId: '', title: meeting.title, studentId: '', parentId: '', teacherId: '',
          scheduledBy: '', startsAt: today, endsAt: today, location: '', agenda: '', response: meeting.response as 'pending', updatedAt: today,
        }))
        partial.announcements = announcementRows.map((item) => ({
          id: item.id, schoolId: SCHOOL_ID, scope: 'school' as const, classId: null, title: item.title, body: '',
          requiresAck: true, authorId: '', signedCount: item.signedCount, audienceCount: item.audienceCount, createdAt: today,
        }))
      })())

      if (need.has('classSummary')) jobs.push((async () => {
        const classId = classIds[0]
        if (!classId) return
        const snap = await getDoc(doc(db, 'classSummary', classId))
        if (!snap.exists()) throw new Error('Class summary is not ready.')
        const board = snap.data() as ClassSummaryDoc
        partial.classes = [{
          id: classId, schoolId: SCHOOL_ID, code: board.code, name: board.name, grade: '', section: '', room: board.room,
          leadTeacherId: '', teacherIds: [],
        }]
        partial.students = board.roster.map((student) => ({
          id: student.id, schoolId: SCHOOL_ID, studentCode: student.id, fullName: student.fullName, classId, rollNo: 0, parentUids: [], userId: null,
        }))
        partial.attendance = board.marked ? [{
          id: `${today}_${classId}`, schoolId: SCHOOL_ID, classId, date: today, marks: {}, recordedBy: '',
        }] : []
        const homeworkItems = Array.isArray(board.homework)
          ? board.homework
          : Object.entries(board.homework).map(([id, item]) => ({ id, ...item }))
        partial.homework = homeworkItems.map((item) => ({
          id: item.id, schoolId: SCHOOL_ID, classId, teacherId: '', subject: item.subject, title: item.title,
          instructions: '', dueAt: item.dueAt, createdAt: item.dueAt,
          completeCount: item.completeCount, pendingCount: item.pendingCount, flaggedCount: item.flaggedCount,
        }))
        const recent = board.recentNotes ? Object.values(board.recentNotes) : board.notes
        partial.notes = recent.map((note) => ({
          id: note.id, schoolId: SCHOOL_ID, studentId: '', classId, teacherId: '', subject: 'General', body: note.body, createdAt: note.createdAt,
        }))
      })())

      if (need.has('meta')) jobs.push((async () => {
        const snap = await getDoc(doc(db, 'schools', SCHOOL_ID))
        const school = snap.data() as SchoolDoc | undefined
        partial.stats = {
          students: school?.studentCount ?? 0,
          guardians: school?.guardianCount ?? 0,
          people: school?.peopleCount ?? 0,
          inactive: school?.inactiveCount ?? 0,
        }
      })())

      if (need.has('classes')) jobs.push((async () => {
        if (role === 'principal' || role === 'admin' || classIds.length === 0) {
          partial.classes = await rows<ClassDoc>(await getDocs(query(collection(db, 'classes'), where('schoolId', '==', SCHOOL_ID), limit(12))))
        } else if (classIds.length === 1) {
          const snap = await getDoc(doc(db, 'classes', classIds[0]))
          partial.classes = snap.exists() ? [{ id: snap.id, ...(snap.data() as ClassDoc) }] : []
        } else {
          partial.classes = await rows<ClassDoc>(await getDocs(query(collection(db, 'classes'), where('schoolId', '==', SCHOOL_ID), limit(12))))
          partial.classes = partial.classes.filter((room) => classIds.includes(room.id))
        }
      })())

      if (need.has('students')) jobs.push((async () => {
        if (role === 'student') {
          const snap = await getDoc(doc(db, 'students', profile.studentId ?? 'missing'))
          partial.students = snap.exists() ? [{ id: snap.id, ...(snap.data() as StudentDoc) }] : []
        } else if (role === 'parent' && ownIds.length) {
          partial.students = await rows<StudentDoc>(await getDocs(query(collection(db, 'students'), where(documentId(), 'in', ownIds.slice(0, 10)))))
        } else if (role === 'teacher' && classIds.length) {
          partial.students = await rows<StudentDoc>(await getDocs(query(collection(db, 'students'), where('classId', classIds.length === 1 ? '==' : 'in', classIds.length === 1 ? classIds[0] : classIds.slice(0, 10)), limit(40))))
        } else {
          partial.students = await rows<StudentDoc>(await getDocs(query(collection(db, 'students'), where('schoolId', '==', SCHOOL_ID), orderBy('fullName'), limit(wide ? 80 : 1))))
        }
      })())

      if (need.has('dashboard')) jobs.push((async () => {
        const studentId = profile.studentId ?? ''
        const briefQuery = role === 'student'
          ? null
          : query(collection(db, 'familyBrief'), where('parentUids', 'array-contains', uid), limit(6))
        const cardQuery = role === 'student'
          ? query(collection(db, 'diaryCards'), where('studentId', '==', studentId), limit(8))
          : query(collection(db, 'diaryCards'), where('studentId', 'in', ownIds.slice(0, 10)), limit(12))
        const [briefResult, cardSnap] = await Promise.all([
          role === 'student' ? getDoc(doc(db, 'familyBrief', studentId || 'missing')) : getDocs(briefQuery!),
          getDocs(cardQuery),
        ])
        const briefs = role === 'student'
          ? (briefResult as Awaited<ReturnType<typeof getDoc>>).exists()
            ? [{ id: (briefResult as Awaited<ReturnType<typeof getDoc>>).id, ...((briefResult as Awaited<ReturnType<typeof getDoc>>).data() as FamilyBrief) }]
            : []
          : rows<FamilyBrief>(briefResult as { docs: { id: string; data: () => unknown }[] })
        const cards = rows<DiaryCard>(cardSnap)
        partial.students = briefs.map((brief) => ({
          id: brief.studentId, schoolId: brief.schoolId, studentCode: brief.studentId, fullName: brief.fullName,
          classId: brief.classId, rollNo: 0, parentUids: brief.parentUids, userId: null,
        }))
        partial.classes = [...new Map(briefs.map((brief) => [brief.classId, {
          id: brief.classId, schoolId: brief.schoolId, code: brief.className, name: brief.className, grade: '', section: '',
          room: brief.room ?? '', leadTeacherId: '', teacherIds: [],
        }])).values()]
        partial.notes = briefs.filter((brief) => brief.noteBody).map((brief) => ({
          id: `brief-${brief.studentId}`, schoolId: brief.schoolId, studentId: brief.studentId, classId: brief.classId,
          teacherId: '', subject: 'General', body: brief.noteBody ?? '', createdAt: brief.noteAt ?? '',
        }))
        partial.kudos = briefs.filter((brief) => brief.kudosLabel).map((brief) => ({
          id: `kudos-${brief.studentId}`, schoolId: brief.schoolId, studentId: brief.studentId, classId: brief.classId,
          teacherId: '', category: brief.kudosCategory ?? 'Kindness', note: brief.kudosLabel ?? '', createdAt: brief.noteAt ?? '',
        }))
        partial.marks = briefs.filter((brief) => brief.todayStatus).map((brief) => ({
          id: `${today}_${brief.studentId}`, schoolId: brief.schoolId, classId: brief.classId, studentId: brief.studentId,
          date: today, status: brief.todayStatus as MarkDoc['status'], note: '', recordedBy: '',
        }))
        partial.homework = cards.map((card) => ({
          id: card.homeworkId, schoolId: card.schoolId, classId: card.classId, teacherId: '', subject: card.subject,
          title: card.title, instructions: '', dueAt: card.dueAt, hasImage: card.hasImage, createdAt: card.dueAt,
        }))
        partial.submissions = cards.map((card) => ({
          homeworkId: card.homeworkId, studentId: card.studentId, state: card.state, completedAt: card.state === 'complete' ? card.dueAt : null, flagReason: null,
        }))
        if (briefs.length === 0) {
          const classIdsForFamily = role === 'parent' ? profile.childClassIds : profile.classIds
          const classRows = classIdsForFamily.length === 1
            ? await getDoc(doc(db, 'classes', classIdsForFamily[0])).then((snap) => snap.exists() ? [{ id: snap.id, ...(snap.data() as ClassDoc) }] : [])
            : rows<ClassDoc>(await getDocs(query(collection(db, 'classes'), where('schoolId', '==', SCHOOL_ID), limit(12)))).filter((room) => classIdsForFamily.includes(room.id))
          const [studentRows, homeworkRows, noteRows, kudosRows] = await Promise.all([
            role === 'student'
              ? getDoc(doc(db, 'students', profile.studentId ?? 'missing')).then((snap) => snap.exists() ? [{ id: snap.id, ...(snap.data() as StudentDoc) }] : [])
              : rows<StudentDoc>(await getDocs(query(collection(db, 'students'), where(documentId(), 'in', ownIds.slice(0, 10))))),
            classIdsForFamily.length
              ? rows<HomeworkDoc>(await getDocs(query(collection(db, 'homework'), where('classId', classIdsForFamily.length === 1 ? '==' : 'in', classIdsForFamily.length === 1 ? classIdsForFamily[0] : classIdsForFamily.slice(0, 10)), limit(8))))
              : Promise.resolve([]),
            ownIds.length === 1
              ? rows<NoteDoc>(await getDocs(query(collection(db, 'notes'), where('studentId', '==', ownIds[0]), orderBy('createdAt', 'desc'), limit(4))))
              : rows<NoteDoc>(await getDocs(query(collection(db, 'notes'), where('studentId', 'in', ownIds.slice(0, 10)), limit(8)))),
            ownIds.length === 1
              ? rows<KudosDoc>(await getDocs(query(collection(db, 'kudos'), where('studentId', '==', ownIds[0]), limit(4))))
              : rows<KudosDoc>(await getDocs(query(collection(db, 'kudos'), where('studentId', 'in', ownIds.slice(0, 10)), limit(8)))),
          ])
          partial.classes = classRows
          partial.students = studentRows
          partial.homework = homeworkRows
          partial.notes = noteRows
          partial.kudos = kudosRows
          const found = await Promise.all(homeworkRows.flatMap((item) => ownIds.map(async (id) => {
            const snap = await getDoc(doc(db, 'homework', item.id, 'submissions', id))
            return snap.exists() ? [{ homeworkId: item.id, studentId: id, ...(snap.data() as Omit<SubmissionDoc, 'homeworkId' | 'studentId'>) }] : []
          })))
          partial.submissions = found.flat()
        }
      })())

      if (need.has('attendance')) jobs.push((async () => {
        if (role === 'teacher' && !path.startsWith('/attendance') && classIds[0]) {
          partial.attendance = await rows<AttendanceDoc>(await getDocs(query(
            collection(db, 'attendance'),
            where('classId', '==', classIds[0]),
            where('date', '==', today),
            limit(1),
          )))
          return
        }
        const field = role === 'teacher' && classIds[0] ? 'classId' : 'schoolId'
        const value = field === 'classId' ? classIds[0] : SCHOOL_ID
        partial.attendance = await rows<AttendanceDoc>(await getDocs(query(
          collection(db, 'attendance'),
          where(field, '==', value),
          where('date', '>=', cutoff),
          orderBy('date'),
          limit(role === 'teacher' ? 30 : 100),
        )))
      })())

      if (need.has('marks') && ownIds.length) jobs.push((async () => {
        partial.marks = await rows<MarkDoc>(await getDocs(query(
          collection(db, 'marks'),
          where('studentId', 'in', ownIds.slice(0, 10)),
          where('date', '>=', cutoff),
          orderBy('date'),
          limit(40),
        )))
      })())

      if (need.has('homework')) jobs.push((async () => {
        if (path.startsWith('/homework/')) {
          const id = path.split('/')[2]
          const snap = id ? await getDoc(doc(db, 'homework', id)) : null
          partial.homework = snap?.exists() ? [{ id: snap.id, ...(snap.data() as HomeworkDoc) }] : []
          return
        }
        if ((role === 'student' || role === 'parent') && ownIds.length) {
          const cardSnap = role === 'student'
            ? await getDocs(query(collection(db, 'diaryCards'), where('studentId', '==', ownIds[0]), limit(8)))
            : await getDocs(query(collection(db, 'diaryCards'), where('studentId', 'in', ownIds.slice(0, 10)), limit(12)))
          const cards = rows<DiaryCard>(cardSnap)
          const docs = await Promise.all(cards.map((card) => getDoc(doc(db, 'homework', card.homeworkId))))
          partial.homework = docs.map((snap, index) => snap.exists()
            ? { id: snap.id, ...(snap.data() as HomeworkDoc) }
            : { id: cards[index].homeworkId, schoolId: cards[index].schoolId, classId: cards[index].classId, teacherId: '', subject: cards[index].subject, title: cards[index].title, instructions: '', dueAt: cards[index].dueAt, hasImage: cards[index].hasImage, createdAt: cards[index].dueAt })
          partial.submissions = cards.map((card) => ({ homeworkId: card.homeworkId, studentId: card.studentId, state: card.state, completedAt: card.state === 'complete' ? card.dueAt : null, flagReason: null }))
          return
        }
        if (role === 'principal' || role === 'admin') {
          partial.homework = await rows<HomeworkDoc>(await getDocs(query(collection(db, 'homework'), where('schoolId', '==', SCHOOL_ID), limit(homeworkLimit))))
        } else if (classIds.length === 1) {
          partial.homework = await rows<HomeworkDoc>(await getDocs(query(collection(db, 'homework'), where('classId', '==', classIds[0]), limit(homeworkLimit))))
        } else if (classIds.length > 1) {
          partial.homework = await rows<HomeworkDoc>(await getDocs(query(collection(db, 'homework'), where('classId', 'in', classIds.slice(0, 10)), limit(homeworkLimit))))
        } else partial.homework = []
      })())

      if (need.has('notes')) jobs.push((async () => {
        if (ownIds.length === 1) partial.notes = await rows<NoteDoc>(await getDocs(query(collection(db, 'notes'), where('studentId', '==', ownIds[0]), orderBy('createdAt', 'desc'), limit(listLimit))))
        else if (ownIds.length > 1) partial.notes = await rows<NoteDoc>(await getDocs(query(collection(db, 'notes'), where('studentId', 'in', ownIds.slice(0, 10)), limit(listLimit))))
        else if (role === 'teacher' && classIds[0]) partial.notes = await rows<NoteDoc>(await getDocs(query(collection(db, 'notes'), where('classId', '==', classIds[0]), limit(listLimit))))
        else partial.notes = await rows<NoteDoc>(await getDocs(query(collection(db, 'notes'), where('schoolId', '==', SCHOOL_ID), limit(listLimit))))
      })())

      if (need.has('kudos')) jobs.push((async () => {
        if (ownIds.length === 1) partial.kudos = await rows<KudosDoc>(await getDocs(query(collection(db, 'kudos'), where('studentId', '==', ownIds[0]), limit(listLimit))))
        else if (ownIds.length > 1) partial.kudos = await rows<KudosDoc>(await getDocs(query(collection(db, 'kudos'), where('studentId', 'in', ownIds.slice(0, 10)), limit(listLimit))))
        else if (role === 'teacher' && classIds[0]) partial.kudos = await rows<KudosDoc>(await getDocs(query(collection(db, 'kudos'), where('classId', '==', classIds[0]), limit(listLimit))))
        else partial.kudos = await rows<KudosDoc>(await getDocs(query(collection(db, 'kudos'), where('schoolId', '==', SCHOOL_ID), limit(listLimit))))
      })())

      if (need.has('announcements')) jobs.push((async () => {
        if (role === 'principal' || role === 'admin') {
          partial.announcements = await rows<AnnouncementDoc>(await getDocs(query(collection(db, 'announcements'), where('schoolId', '==', SCHOOL_ID), limit(12))))
        } else {
          const [schoolWide, scoped] = await Promise.all([
            getDocs(query(collection(db, 'announcements'), where('scope', '==', 'school'), limit(8))),
            classIds.length === 1
              ? getDocs(query(collection(db, 'announcements'), where('classId', '==', classIds[0]), limit(8)))
              : classIds.length > 1
                ? getDocs(query(collection(db, 'announcements'), where('classId', 'in', classIds.slice(0, 10)), limit(8)))
                : Promise.resolve({ docs: [] as { id: string; data: () => AnnouncementDoc }[] }),
          ])
          partial.announcements = [...await rows<AnnouncementDoc>(schoolWide), ...await rows<AnnouncementDoc>(scoped)]
        }
      })())

      if (need.has('meetings')) jobs.push((async () => {
        const field = role === 'parent' ? 'parentId' : role === 'teacher' ? 'teacherId' : role === 'student' ? 'studentId' : 'schoolId'
        const value = field === 'studentId' ? profile.studentId ?? '' : field === 'schoolId' ? SCHOOL_ID : uid
        partial.meetings = await rows<MeetingDoc>(await getDocs(query(collection(db, 'meetings'), where(field, '==', value), limit(path === '/today' || path === '/timeline' ? 8 : 20))))
      })())

      if (need.has('users')) jobs.push((async () => {
        const userLimit = path.startsWith('/admin') || path.startsWith('/circulars') || path.startsWith('/meetings') ? 200 : PAGE
        const snap = await getDocs(query(collection(db, 'users'), where('schoolId', '==', SCHOOL_ID), orderBy('displayName'), limit(userLimit)))
        userCursor.current = snap.docs.at(-1) ?? null
        if (!cancel) setHasMoreUsers(snap.size === userLimit)
        partial.users = await rows<UserProfile>(snap)
      })())

      if (need.has('audit')) jobs.push((async () => {
        partial.auditLogs = await rows<AuditDoc>(await getDocs(query(collection(db, 'auditLogs'), where('schoolId', '==', SCHOOL_ID), orderBy('createdAt', 'desc'), limit(12))))
      })())

      const settled = await Promise.allSettled(jobs)
      const failures = settled.flatMap((result) => result.status === 'rejected' ? [result.reason instanceof Error ? result.reason.message : 'A section could not be loaded.'] : [])
      let homework = partial.homework ?? []
      let submissions: SubmissionDoc[] = partial.submissions ?? []
      if (need.has('submissions') && !need.has('dashboard') && (ownIds.length || path.startsWith('/homework/'))) {
        const ids = homework.map((item) => item.id)
        try {
          if (path.startsWith('/homework/')) {
            const homeworkId = path.split('/')[2]
            if (homeworkId && (role === 'teacher' || role === 'principal' || role === 'admin')) {
              const snap = await getDocs(query(collection(db, 'homework', homeworkId, 'submissions'), limit(40)))
              submissions = snap.docs.map((row) => ({ homeworkId, studentId: row.id, ...(row.data() as Omit<SubmissionDoc, 'homeworkId' | 'studentId'>) }))
            } else if (homeworkId) {
              const found = await Promise.all(ownIds.map(async (studentId) => {
                const snap = await getDoc(doc(db, 'homework', homeworkId, 'submissions', studentId))
                return snap.exists() ? [{ homeworkId, studentId, ...(snap.data() as Omit<SubmissionDoc, 'homeworkId' | 'studentId'>) }] : []
              }))
              submissions = found.flat()
            }
          } else {
            const found = await Promise.all(ids.flatMap((homeworkId) => ownIds.map(async (studentId) => {
              const snap = await getDoc(doc(db, 'homework', homeworkId, 'submissions', studentId))
              return snap.exists() ? [{ homeworkId, studentId, ...(snap.data() as Omit<SubmissionDoc, 'homeworkId' | 'studentId'>) }] : []
            })))
            submissions = found.flat()
          }
        } catch (reason) {
          failures.push(reason instanceof Error ? reason.message : 'Submissions could not be loaded.')
        }
      }
      let reads: ReadDoc[] = []
      if (need.has('reads') && partial.announcements) {
        const rows = await Promise.all(partial.announcements.map(async (item) => {
          const snap = await getDoc(doc(db, 'announcements', item.id, 'reads', uid))
          return snap.exists() ? [{ announcementId: item.id, uid, ...(snap.data() as Omit<ReadDoc, 'announcementId' | 'uid'>) }] : []
        }))
        reads = rows.flat()
      }
      if (cancel) return
      setSliceErrors(failures)
      setError(failures.length > 0 && settled.length > 0 && settled.every((result) => result.status === 'rejected') ? failures[0] : '')
      setData((current) => {
        const next = {
          ...current,
          ...partial,
          homework: partial.homework ?? (need.has('homework') ? homework : current.homework),
          submissions: partial.submissions ?? (need.has('submissions') ? submissions : current.submissions),
          reads: need.has('reads') ? reads : current.reads,
          stats: partial.stats ?? current.stats,
        }
        writeDiaryCache(uid, next)
        return next
      })
      performance.mark('diary:data')
      noteSdkDelivered()
      painted.current = true
      setLoading(false)
      setRefreshing(false)
    }

    void run().catch((reason: unknown) => {
      if (!cancel) {
        setError(reason instanceof Error ? reason.message : 'The diary could not be loaded.')
        setLoading(false)
        setRefreshing(false)
      }
    })
    return () => { cancel = true }
  }, [profile, uid, user, location.pathname, tick, wantStudents, today])

  const insertHomework = useCallback((item: WithId<HomeworkDoc>, rows: SubmissionDoc[]) => {
    setData((current) => ({
      ...current,
      homework: [item, ...current.homework.filter((row) => row.id !== item.id)],
      submissions: [...rows, ...current.submissions.filter((row) => row.homeworkId !== item.id)],
    }))
  }, [])

  const patchSubmission = useCallback((row: SubmissionDoc) => {
    setData((current) => ({
      ...current,
      submissions: [row, ...current.submissions.filter((item) => !(item.homeworkId === row.homeworkId && item.studentId === row.studentId))],
      homework: current.homework.map((item) => item.id === row.homeworkId && row.state === 'complete'
        ? { ...item, pendingCount: Math.max(0, (item.pendingCount ?? 1) - 1), completeCount: (item.completeCount ?? 0) + 1 }
        : item),
    }))
  }, [])

  const loadMoreUsers = useCallback(async () => {
    if (!userCursor.current) return
    const snap = await getDocs(query(collection(db, 'users'), where('schoolId', '==', SCHOOL_ID), orderBy('displayName'), startAfter(userCursor.current), limit(PAGE)))
    userCursor.current = snap.docs.at(-1) ?? userCursor.current
    setHasMoreUsers(snap.size === PAGE)
    const more = await rows<UserProfile>(snap)
    setData((current) => ({ ...current, users: [...current.users, ...more] }))
  }, [])

  const ensureStudents = useCallback(() => setWantStudents(true), [])

  const value = useMemo<SchoolValue>(() => ({
    loading, refreshing, error, today, ...data, notifications, sliceErrors, hasMoreUsers,
    refresh: () => setTick((value) => value + 1),
    loadMoreUsers, ensureStudents, insertHomework, patchSubmission,
  }), [loading, refreshing, error, today, data, notifications, sliceErrors, hasMoreUsers, loadMoreUsers, ensureStudents, insertHomework, patchSubmission])

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
}

export function useSchool() {
  const value = useContext(SchoolContext)
  if (!value) throw new Error('School missing')
  return value
}
