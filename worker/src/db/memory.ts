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
import { applySeed } from '../seed/apply'
import type { Repo } from './repo'

interface MemoryState {
  settings: SchoolSettings | null
  users: User[]
  classes: ClassRoom[]
  assignments: TeacherAssignment[]
  links: GuardianLink[]
  homework: Homework[]
  statuses: HomeworkStatus[]
  comments: HomeworkComment[]
  attendance: Attendance[]
  notes: ProgressNote[]
  meetings: Meeting[]
  announcements: Announcement[]
  acks: AnnouncementAck[]
  notifications: Notification[]
  audit: AuditEvent[]
  attachments: Map<string, string>
}

function emptyState(): MemoryState {
  return {
    settings: null,
    users: [],
    classes: [],
    assignments: [],
    links: [],
    homework: [],
    statuses: [],
    comments: [],
    attendance: [],
    notes: [],
    meetings: [],
    announcements: [],
    acks: [],
    notifications: [],
    audit: [],
    attachments: new Map(),
  }
}

export function createMemoryRepo(): Repo {
  const state = emptyState()

  const repo: Repo = {
    async getSettings() {
      return state.settings
    },
    async saveSettings(settings) {
      state.settings = structuredClone(settings)
    },
    async listUsers() {
      return state.users.map((row) => structuredClone(row))
    },
    async getUser(id) {
      return structuredClone(state.users.find((row) => row.id === id) ?? null)
    },
    async insertUser(user) {
      state.users.push(structuredClone(user))
    },
    async updateUser(user) {
      const index = state.users.findIndex((row) => row.id === user.id)
      if (index >= 0) state.users[index] = structuredClone(user)
    },
    async listClasses() {
      return state.classes.map((row) => structuredClone(row))
    },
    async getClass(id) {
      return structuredClone(state.classes.find((row) => row.id === id) ?? null)
    },
    async insertClass(room) {
      state.classes.push(structuredClone(room))
    },
    async updateClass(room) {
      const index = state.classes.findIndex((row) => row.id === room.id)
      if (index >= 0) state.classes[index] = structuredClone(room)
    },
    async listAssignments() {
      return state.assignments.map((row) => structuredClone(row))
    },
    async insertAssignment(row) {
      state.assignments.push(structuredClone(row))
    },
    async deleteAssignment(id) {
      state.assignments = state.assignments.filter((row) => row.id !== id)
    },
    async listLinks() {
      return state.links.map((row) => structuredClone(row))
    },
    async insertLink(row) {
      state.links.push(structuredClone(row))
    },
    async updateLink(row) {
      const index = state.links.findIndex((item) => item.id === row.id)
      if (index >= 0) state.links[index] = structuredClone(row)
    },
    async listHomework() {
      return state.homework.map((row) => structuredClone(row))
    },
    async getHomework(id) {
      return structuredClone(state.homework.find((row) => row.id === id) ?? null)
    },
    async insertHomework(row) {
      state.homework.push(structuredClone(row))
    },
    async updateHomework(row) {
      const index = state.homework.findIndex((item) => item.id === row.id)
      if (index >= 0) state.homework[index] = structuredClone(row)
    },
    async listHomeworkStatuses() {
      return state.statuses.map((row) => structuredClone(row))
    },
    async upsertHomeworkStatus(row) {
      const index = state.statuses.findIndex(
        (item) => item.homeworkId === row.homeworkId && item.studentId === row.studentId,
      )
      if (index >= 0) state.statuses[index] = structuredClone(row)
      else state.statuses.push(structuredClone(row))
    },
    async listComments() {
      return state.comments.map((row) => structuredClone(row))
    },
    async insertComment(row) {
      state.comments.push(structuredClone(row))
    },
    async listAttendance() {
      return state.attendance.map((row) => structuredClone(row))
    },
    async upsertAttendance(row) {
      const index = state.attendance.findIndex(
        (item) => item.classId === row.classId && item.studentId === row.studentId && item.date === row.date,
      )
      if (index >= 0) state.attendance[index] = structuredClone(row)
      else state.attendance.push(structuredClone(row))
    },
    async listNotes() {
      return state.notes.map((row) => structuredClone(row))
    },
    async getNote(id) {
      return structuredClone(state.notes.find((row) => row.id === id) ?? null)
    },
    async insertNote(row) {
      state.notes.push(structuredClone(row))
    },
    async updateNote(row) {
      const index = state.notes.findIndex((item) => item.id === row.id)
      if (index >= 0) state.notes[index] = structuredClone(row)
    },
    async listMeetings() {
      return state.meetings.map((row) => structuredClone(row))
    },
    async getMeeting(id) {
      return structuredClone(state.meetings.find((row) => row.id === id) ?? null)
    },
    async insertMeeting(row) {
      state.meetings.push(structuredClone(row))
    },
    async updateMeeting(row) {
      const index = state.meetings.findIndex((item) => item.id === row.id)
      if (index >= 0) state.meetings[index] = structuredClone(row)
    },
    async listAnnouncements() {
      return state.announcements.map((row) => structuredClone(row))
    },
    async getAnnouncement(id) {
      return structuredClone(state.announcements.find((row) => row.id === id) ?? null)
    },
    async insertAnnouncement(row) {
      state.announcements.push(structuredClone(row))
    },
    async listAcks() {
      return state.acks.map((row) => structuredClone(row))
    },
    async insertAck(row) {
      state.acks.push(structuredClone(row))
    },
    async listNotifications() {
      return state.notifications.map((row) => structuredClone(row))
    },
    async insertNotification(row) {
      state.notifications.push(structuredClone(row))
    },
    async updateNotification(row) {
      const index = state.notifications.findIndex((item) => item.id === row.id)
      if (index >= 0) state.notifications[index] = structuredClone(row)
    },
    async listAudit() {
      return state.audit.map((row) => structuredClone(row))
    },
    async insertAudit(row) {
      state.audit.push(structuredClone(row))
    },
    async saveAttachment(ownerId, dataUrl) {
      if (!dataUrl) state.attachments.delete(ownerId)
      else state.attachments.set(ownerId, dataUrl)
    },
    async readAttachment(ownerId) {
      return state.attachments.get(ownerId) ?? null
    },
    async reset() {
      const fresh = emptyState()
      Object.assign(state, fresh)
      state.attachments = new Map()
      await applySeed(repo)
    },
  }

  return repo
}
