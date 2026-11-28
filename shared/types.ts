export type Role = 'principal' | 'admin' | 'teacher' | 'student' | 'parent'
export type UserStatus = 'active' | 'deactivated' | 'pending'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type HomeworkState = 'pending' | 'complete' | 'flagged'
export type HomeworkLifecycle = 'published' | 'draft' | 'archived'
export type MeetingResponse = 'pending' | 'accepted' | 'declined'
export type LinkStatus = 'active' | 'needs_review'
export type AnnouncementScope = 'school' | 'class'
export type TimeStyle = 'short' | 'medium' | 'long'

export interface UserPreferences {
  timeStyle: TimeStyle
}

export interface User {
  id: string
  email: string
  displayName: string
  role: Role
  status: UserStatus
  initials: string
  classId: string | null
  studentNumber: string | null
  listedInDemo: boolean
  preferences: UserPreferences
  createdAt: string
  updatedAt: string
}

export interface SchoolSettings {
  id: string
  schoolName: string
  academicYear: string
  termLabel: string
  ready: boolean
  updatedAt: string
}

export interface SchedulePeriod {
  label: string
  subject: string
  teacher: string
  start: string
  end: string
  room: string
  kind: 'class' | 'break'
}

export interface ClassRoom {
  id: string
  name: string
  gradeLabel: string
  room: string
  leadTeacherId: string
  schedule: SchedulePeriod[]
  createdAt: string
}

export interface TeacherAssignment {
  id: string
  teacherId: string
  classId: string
  isLead: boolean
}

export interface GuardianLink {
  id: string
  parentId: string
  studentId: string
  relationship: string
  status: LinkStatus
  createdAt: string
}

export interface Homework {
  id: string
  classId: string
  teacherId: string
  subject: string
  title: string
  instructions: string
  dueAt: string
  lifecycle: HomeworkLifecycle
  hasImage: boolean
  imageName: string | null
  imageMime: string | null
  imageBytes: number | null
  createdAt: string
  updatedAt: string
}

export interface HomeworkStatus {
  id: string
  homeworkId: string
  studentId: string
  state: HomeworkState
  completedAt: string | null
  flagReason: string | null
  updatedAt: string
}

export interface HomeworkComment {
  id: string
  homeworkId: string
  studentId: string
  authorId: string
  body: string
  createdAt: string
}

export interface Attendance {
  id: string
  classId: string
  studentId: string
  date: string
  status: AttendanceStatus
  note: string | null
  recordedBy: string
  createdAt: string
  updatedAt: string
}

export interface ProgressNote {
  id: string
  studentId: string
  teacherId: string
  classId: string
  subject: string
  body: string
  createdAt: string
  updatedAt: string
}

export interface Meeting {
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
  createdAt: string
  updatedAt: string
}

export interface Announcement {
  id: string
  scope: AnnouncementScope
  classId: string | null
  authorId: string
  title: string
  body: string
  requiresAck: boolean
  createdAt: string
  updatedAt: string
}

export interface AnnouncementAck {
  id: string
  announcementId: string
  userId: string
  studentId: string | null
  signedName: string
  createdAt: string
}

export interface Notification {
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

export interface AuditEvent {
  id: string
  actorId: string
  action: string
  entityType: string
  entityId: string
  detailJson: string
  createdAt: string
}

export interface DemoProfile {
  id: string
  displayName: string
  role: Role
  status: UserStatus
  initials: string
  subtitle: string
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
  }
}
