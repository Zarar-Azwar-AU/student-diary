import type {
  Announcement,
  AnnouncementAck,
  Attendance,
  AuditEvent,
  ClassRoom,
  GuardianLink,
  Homework,
  HomeworkComment,
  HomeworkStatus,
  Meeting,
  Notification,
  ProgressNote,
  SchoolSettings,
  TeacherAssignment,
  User,
} from '../../../shared/types'

export interface Repo {
  getSettings(): Promise<SchoolSettings | null>
  saveSettings(settings: SchoolSettings): Promise<void>

  listUsers(): Promise<User[]>
  getUser(id: string): Promise<User | null>
  insertUser(user: User): Promise<void>
  updateUser(user: User): Promise<void>

  listClasses(): Promise<ClassRoom[]>
  getClass(id: string): Promise<ClassRoom | null>
  insertClass(room: ClassRoom): Promise<void>
  updateClass(room: ClassRoom): Promise<void>

  listAssignments(): Promise<TeacherAssignment[]>
  insertAssignment(row: TeacherAssignment): Promise<void>
  deleteAssignment(id: string): Promise<void>

  listLinks(): Promise<GuardianLink[]>
  insertLink(row: GuardianLink): Promise<void>
  updateLink(row: GuardianLink): Promise<void>

  listHomework(): Promise<Homework[]>
  getHomework(id: string): Promise<Homework | null>
  insertHomework(row: Homework): Promise<void>
  updateHomework(row: Homework): Promise<void>

  listHomeworkStatuses(): Promise<HomeworkStatus[]>
  upsertHomeworkStatus(row: HomeworkStatus): Promise<void>

  listComments(): Promise<HomeworkComment[]>
  insertComment(row: HomeworkComment): Promise<void>

  listAttendance(): Promise<Attendance[]>
  upsertAttendance(row: Attendance): Promise<void>

  listNotes(): Promise<ProgressNote[]>
  getNote(id: string): Promise<ProgressNote | null>
  insertNote(row: ProgressNote): Promise<void>
  updateNote(row: ProgressNote): Promise<void>

  listMeetings(): Promise<Meeting[]>
  getMeeting(id: string): Promise<Meeting | null>
  insertMeeting(row: Meeting): Promise<void>
  updateMeeting(row: Meeting): Promise<void>

  listAnnouncements(): Promise<Announcement[]>
  getAnnouncement(id: string): Promise<Announcement | null>
  insertAnnouncement(row: Announcement): Promise<void>

  listAcks(): Promise<AnnouncementAck[]>
  insertAck(row: AnnouncementAck): Promise<void>

  listNotifications(): Promise<Notification[]>
  insertNotification(row: Notification): Promise<void>
  updateNotification(row: Notification): Promise<void>

  listAudit(): Promise<AuditEvent[]>
  insertAudit(row: AuditEvent): Promise<void>

  saveAttachment(ownerId: string, dataUrl: string | null): Promise<void>
  readAttachment(ownerId: string): Promise<string | null>

  reset(): Promise<void>
}
