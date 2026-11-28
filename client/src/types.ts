import type {
  AnnouncementScope,
  AttendanceStatus,
  HomeworkLifecycle,
  HomeworkState,
  MeetingResponse,
  Role,
  SchedulePeriod,
  TimeStyle,
  UserStatus,
} from '../../shared/types'

export interface Viewer {
  id: string
  displayName: string
  role: Role
  status: UserStatus
  initials: string
  classId: string | null
  studentNumber: string | null
  email?: string
  preferences?: { timeStyle: TimeStyle }
}

export interface ChildCard extends Viewer {
  className: string
  relationship?: string
}

export interface SchoolInfo {
  schoolName: string
  academicYear: string
  termLabel: string
}

export interface MeResponse {
  user: Viewer
  school: SchoolInfo | null
  children: ChildCard[]
  classes: { id: string; name: string; room: string; gradeLabel: string }[]
  unread: number
  deliveryLabel: string
}

export interface DemoProfile {
  id: string
  displayName: string
  role: Role
  status: UserStatus
  initials: string
  subtitle: string
}

export interface HomeworkCard {
  id: string
  classId: string
  className: string
  subject: string
  title: string
  instructions: string
  dueAt: string
  lifecycle: HomeworkLifecycle
  teacherId: string
  teacherName: string
  hasImage: boolean
  imageName: string | null
  imageBytes: number | null
  myState: HomeworkState | null
  completeCount: number | null
  flaggedCount: number | null
  studentCount: number | null
  openQuestionCount: number | null
  threadCount: number
}

export interface NoteCard {
  id: string
  studentId: string
  teacherId: string
  classId: string
  subject: string
  body: string
  createdAt: string
  updatedAt: string
  studentName: string
  teacherName: string
  className: string
}

export interface MeetingCard {
  id: string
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
  studentName: string
  parentName: string
  teacherName: string
  schedulerName: string
}

export interface AnnouncementCard {
  id: string
  scope: AnnouncementScope
  classId: string | null
  authorId: string
  title: string
  body: string
  requiresAck: boolean
  createdAt: string
  authorName: string
  className: string
  acknowledged: boolean
  acknowledgment: { signedName: string; createdAt: string } | null
}

export interface Notice {
  id: string
  userId: string
  kind: string
  title: string
  body: string
  href: string | null
  readAt: string | null
  deliveryLabel: string
  createdAt: string
}

export interface AttendanceSummary {
  present: number
  absent: number
  late: number
  excused: number
  unmarked: number
  total: number
}

export interface RosterStudent {
  studentId: string
  displayName: string
  initials: string
  studentNumber: string | null
  status: AttendanceStatus | null
  note: string
  guardians: { name: string; relationship: string }[]
}

export interface ClassInfo {
  id: string
  name: string
  gradeLabel: string
  room: string
  leadTeacherId: string
  leadTeacherName: string
  schedule: SchedulePeriod[]
  studentCount: number
}

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral' | 'info'
