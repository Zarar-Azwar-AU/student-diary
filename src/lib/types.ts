export type Role = 'principal' | 'admin' | 'teacher' | 'student' | 'parent'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type HomeworkState = 'pending' | 'complete' | 'flagged'
export type Priority = 'urgent' | 'action' | 'fyi'
export type MeetingResponse = 'pending' | 'accepted' | 'declined'

export interface UserProfile {
  email: string
  displayName: string
  role: Role
  initials: string
  color: string
  schoolId: string
  active: boolean
  classIds: string[]
  childIds: string[]
  childClassIds: string[]
  studentId: string | null
  phone: string | null
}

export interface SchoolDoc {
  name: string
  academicYear: string
  term: string
  city: string
  studentCount?: number
  guardianCount?: number
  peopleCount?: number
  inactiveCount?: number
}

export interface ClassDoc {
  schoolId: string
  code: string
  name: string
  grade: string
  section: string
  room: string
  leadTeacherId: string
  teacherIds: string[]
  studentCount?: number
}

export interface StudentDoc {
  schoolId: string
  studentCode: string
  fullName: string
  classId: string
  rollNo: number
  parentUids: string[]
  userId: string | null
}

export interface AttendanceMark {
  status: AttendanceStatus
  note: string
}

export interface AttendanceDoc {
  schoolId: string
  classId: string
  date: string
  marks: Record<string, AttendanceMark>
  recordedBy: string
  importBatch?: boolean
}

export interface MarkDoc {
  schoolId: string
  classId: string
  studentId: string
  date: string
  status: AttendanceStatus
  note: string
  recordedBy: string
}

export interface HomeworkDoc {
  schoolId: string
  classId: string
  teacherId: string
  subject: string
  title: string
  instructions: string
  dueAt: string
  imageDataUrl?: string | null
  hasImage?: boolean
  pendingCount?: number
  completeCount?: number
  flaggedCount?: number
  createdAt: string
  importBatch?: boolean
}

export interface SubmissionDoc {
  homeworkId: string
  studentId: string
  state: HomeworkState
  completedAt: string | null
  flagReason: string | null
  importBatch?: boolean
}

export interface MessageDoc {
  homeworkId: string
  studentId: string
  authorId: string
  body: string
  createdAt: string
  importBatch?: boolean
}

export interface NoteDoc {
  schoolId: string
  studentId: string
  classId: string
  teacherId: string
  subject: string
  body: string
  createdAt: string
  importBatch?: boolean
}

export interface KudosDoc {
  schoolId: string
  studentId: string
  classId: string
  teacherId: string
  category: 'Helpful' | 'Creative' | 'Leadership' | 'Kindness'
  note: string
  createdAt: string
  importBatch?: boolean
}

export interface AnnouncementDoc {
  schoolId: string
  scope: 'school' | 'class'
  classId: string | null
  title: string
  body: string
  requiresAck: boolean
  authorId: string
  signedCount?: number
  audienceCount?: number
  createdAt: string
  importBatch?: boolean
}

export interface ReadDoc {
  announcementId: string
  uid: string
  readAt: string
  signedAt: string | null
  signature: string | null
  studentId: string | null
}

export interface MeetingDoc {
  schoolId: string
  classId: string
  title: string
  studentId: string
  parentId: string
  teacherId: string
  scheduledBy: string
  startsAt: string
  endsAt: string
  location: string
  agenda: string
  response: MeetingResponse
  updatedAt: string
  importBatch?: boolean
}

export interface NoticeDoc {
  schoolId: string
  uid: string
  classId?: string | null
  kind?: 'question' | 'circular' | 'meeting' | 'fyi' | 'urgent'
  priority: Priority
  title: string
  body: string
  href: string
  readAt: string | null
  deliveryLabel: string
  createdAt: string
  fromUid?: string
}

export interface AuditDoc {
  schoolId: string
  actorId: string
  action: string
  detail: string
  createdAt: string
}

export interface Persona {
  uid: string
  email: string
  password: string
  role: Role
  displayName: string
  blurb: string
}

export const SCHOOL_ID = 'oakridge'
export const DEMO_PASSWORD = 'OakridgeDemo!26'
export const SIMULATED = 'In-app only. No email, SMS, or WhatsApp was sent.'

export const PERSONAS: Persona[] = [
  { uid: 'uid_parveen', email: 'parveen.akhtar@oakridge.test', password: DEMO_PASSWORD, role: 'principal', displayName: 'Parveen Akhtar', blurb: 'Live attendance, circular proof, and PTMs' },
  { uid: 'uid_imran', email: 'imran.qureshi@oakridge.test', password: DEMO_PASSWORD, role: 'admin', displayName: 'Imran Qureshi', blurb: 'Excel onboarding, links, and the audit log' },
  { uid: 'uid_tahira', email: 'tahira.malik@oakridge.test', password: DEMO_PASSWORD, role: 'teacher', displayName: 'Tahira Malik', blurb: 'Mark Grade 5-B in about 30 seconds' },
  { uid: 'uid_saad', email: 'saad.khan@oakridge.test', password: DEMO_PASSWORD, role: 'student', displayName: 'Saad Khan', blurb: 'Due today, a private question, a star' },
  { uid: 'uid_ayesha', email: 'ayesha.siddiqui@oakridge.test', password: DEMO_PASSWORD, role: 'parent', displayName: 'Ayesha Siddiqui', blurb: 'Saad in 5-B and Zara in 7-A, one timeline' },
]
