import { and, eq } from 'drizzle-orm'
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1'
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
  SchedulePeriod,
  TeacherAssignment,
  User,
  UserPreferences,
} from '../../../shared/types'
import { applySeed } from '../seed/apply'
import type { Repo } from './repo'
import * as schema from './schema'

const CHUNK = 30_000

const DELETE_ORDER = [
  'attachment_chunks',
  'audit_events',
  'notifications',
  'announcement_acknowledgments',
  'announcements',
  'meetings',
  'progress_notes',
  'attendance',
  'homework_comments',
  'homework_status',
  'homework',
  'guardian_links',
  'teacher_assignments',
  'classes',
  'users',
  'school_settings',
]

function bool(value: number): boolean {
  return value === 1
}

function parsePreferences(raw: string): UserPreferences {
  try {
    const value = JSON.parse(raw) as { timeStyle?: string }
    if (value.timeStyle === 'short' || value.timeStyle === 'long' || value.timeStyle === 'medium') {
      return { timeStyle: value.timeStyle }
    }
  } catch {
    /* default */
  }
  return { timeStyle: 'medium' }
}

function parseSchedule(raw: string): SchedulePeriod[] {
  try {
    const value = JSON.parse(raw) as SchedulePeriod[]
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function toUser(row: typeof schema.users.$inferSelect): User {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role: row.role as User['role'],
    status: row.status as User['status'],
    initials: row.initials,
    classId: row.classId,
    studentNumber: row.studentNumber,
    listedInDemo: bool(row.listedInDemo),
    preferences: parsePreferences(row.preferencesJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function toClass(row: typeof schema.classes.$inferSelect): ClassRoom {
  return {
    id: row.id,
    name: row.name,
    gradeLabel: row.gradeLabel,
    room: row.room,
    leadTeacherId: row.leadTeacherId,
    schedule: parseSchedule(row.scheduleJson),
    createdAt: row.createdAt,
  }
}

function toHomework(row: typeof schema.homework.$inferSelect): Homework {
  return {
    id: row.id,
    classId: row.classId,
    teacherId: row.teacherId,
    subject: row.subject,
    title: row.title,
    instructions: row.instructions,
    dueAt: row.dueAt,
    lifecycle: row.lifecycle as Homework['lifecycle'],
    hasImage: bool(row.hasImage),
    imageName: row.imageName,
    imageMime: row.imageMime,
    imageBytes: row.imageBytes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

type Database = DrizzleD1Database<typeof schema>

export function createD1Repo(d1: D1Database): Repo {
  const db: Database = drizzle(d1, { schema })

  const repo: Repo = {
    async getSettings() {
      const rows = await db.select().from(schema.schoolSettings).where(eq(schema.schoolSettings.id, 'school'))
      const row = rows[0]
      if (!row) return null
      return {
        id: row.id,
        schoolName: row.schoolName,
        academicYear: row.academicYear,
        termLabel: row.termLabel,
        ready: bool(row.ready),
        updatedAt: row.updatedAt,
      }
    },
    async saveSettings(settings) {
      await db
        .insert(schema.schoolSettings)
        .values({
          id: settings.id,
          schoolName: settings.schoolName,
          academicYear: settings.academicYear,
          termLabel: settings.termLabel,
          ready: settings.ready ? 1 : 0,
          updatedAt: settings.updatedAt,
        })
        .onConflictDoUpdate({
          target: schema.schoolSettings.id,
          set: {
            schoolName: settings.schoolName,
            academicYear: settings.academicYear,
            termLabel: settings.termLabel,
            ready: settings.ready ? 1 : 0,
            updatedAt: settings.updatedAt,
          },
        })
    },
    async listUsers() {
      return (await db.select().from(schema.users)).map(toUser)
    },
    async getUser(id) {
      const rows = await db.select().from(schema.users).where(eq(schema.users.id, id))
      return rows[0] ? toUser(rows[0]) : null
    },
    async insertUser(user) {
      await db.insert(schema.users).values({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        status: user.status,
        initials: user.initials,
        classId: user.classId,
        studentNumber: user.studentNumber,
        listedInDemo: user.listedInDemo ? 1 : 0,
        preferencesJson: JSON.stringify(user.preferences),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
    },
    async updateUser(user) {
      await db
        .update(schema.users)
        .set({
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          status: user.status,
          initials: user.initials,
          classId: user.classId,
          studentNumber: user.studentNumber,
          listedInDemo: user.listedInDemo ? 1 : 0,
          preferencesJson: JSON.stringify(user.preferences),
          updatedAt: user.updatedAt,
        })
        .where(eq(schema.users.id, user.id))
    },
    async listClasses() {
      return (await db.select().from(schema.classes)).map(toClass)
    },
    async getClass(id) {
      const rows = await db.select().from(schema.classes).where(eq(schema.classes.id, id))
      return rows[0] ? toClass(rows[0]) : null
    },
    async insertClass(room) {
      await db.insert(schema.classes).values({
        id: room.id,
        name: room.name,
        gradeLabel: room.gradeLabel,
        room: room.room,
        leadTeacherId: room.leadTeacherId,
        scheduleJson: JSON.stringify(room.schedule),
        createdAt: room.createdAt,
      })
    },
    async updateClass(room) {
      await db
        .update(schema.classes)
        .set({
          name: room.name,
          gradeLabel: room.gradeLabel,
          room: room.room,
          leadTeacherId: room.leadTeacherId,
          scheduleJson: JSON.stringify(room.schedule),
        })
        .where(eq(schema.classes.id, room.id))
    },
    async listAssignments() {
      return (await db.select().from(schema.teacherAssignments)).map(
        (row): TeacherAssignment => ({
          id: row.id,
          teacherId: row.teacherId,
          classId: row.classId,
          isLead: bool(row.isLead),
        }),
      )
    },
    async insertAssignment(row) {
      await db.insert(schema.teacherAssignments).values({
        id: row.id,
        teacherId: row.teacherId,
        classId: row.classId,
        isLead: row.isLead ? 1 : 0,
      })
    },
    async deleteAssignment(id) {
      await db.delete(schema.teacherAssignments).where(eq(schema.teacherAssignments.id, id))
    },
    async listLinks() {
      return (await db.select().from(schema.guardianLinks)).map(
        (row): GuardianLink => ({
          id: row.id,
          parentId: row.parentId,
          studentId: row.studentId,
          relationship: row.relationship,
          status: row.status as GuardianLink['status'],
          createdAt: row.createdAt,
        }),
      )
    },
    async insertLink(row) {
      await db.insert(schema.guardianLinks).values(row)
    },
    async updateLink(row) {
      await db
        .update(schema.guardianLinks)
        .set({
          relationship: row.relationship,
          status: row.status,
        })
        .where(eq(schema.guardianLinks.id, row.id))
    },
    async listHomework() {
      return (await db.select().from(schema.homework)).map(toHomework)
    },
    async getHomework(id) {
      const rows = await db.select().from(schema.homework).where(eq(schema.homework.id, id))
      return rows[0] ? toHomework(rows[0]) : null
    },
    async insertHomework(row) {
      await db.insert(schema.homework).values({
        ...row,
        hasImage: row.hasImage ? 1 : 0,
      })
    },
    async updateHomework(row) {
      await db
        .update(schema.homework)
        .set({
          classId: row.classId,
          teacherId: row.teacherId,
          subject: row.subject,
          title: row.title,
          instructions: row.instructions,
          dueAt: row.dueAt,
          lifecycle: row.lifecycle,
          hasImage: row.hasImage ? 1 : 0,
          imageName: row.imageName,
          imageMime: row.imageMime,
          imageBytes: row.imageBytes,
          updatedAt: row.updatedAt,
        })
        .where(eq(schema.homework.id, row.id))
    },
    async listHomeworkStatuses() {
      return (await db.select().from(schema.homeworkStatus)).map(
        (row): HomeworkStatus => ({
          id: row.id,
          homeworkId: row.homeworkId,
          studentId: row.studentId,
          state: row.state as HomeworkStatus['state'],
          completedAt: row.completedAt,
          flagReason: row.flagReason,
          updatedAt: row.updatedAt,
        }),
      )
    },
    async upsertHomeworkStatus(row) {
      const existing = await db
        .select()
        .from(schema.homeworkStatus)
        .where(and(eq(schema.homeworkStatus.homeworkId, row.homeworkId), eq(schema.homeworkStatus.studentId, row.studentId)))
      if (existing[0]) {
        await db
          .update(schema.homeworkStatus)
          .set({
            state: row.state,
            completedAt: row.completedAt,
            flagReason: row.flagReason,
            updatedAt: row.updatedAt,
          })
          .where(eq(schema.homeworkStatus.id, existing[0].id))
        return
      }
      await db.insert(schema.homeworkStatus).values(row)
    },
    async listComments() {
      return (await db.select().from(schema.homeworkComments)).map(
        (row): HomeworkComment => ({
          id: row.id,
          homeworkId: row.homeworkId,
          studentId: row.studentId,
          authorId: row.authorId,
          body: row.body,
          createdAt: row.createdAt,
        }),
      )
    },
    async insertComment(row) {
      await db.insert(schema.homeworkComments).values(row)
    },
    async listAttendance() {
      return (await db.select().from(schema.attendance)).map(
        (row): Attendance => ({
          id: row.id,
          classId: row.classId,
          studentId: row.studentId,
          date: row.date,
          status: row.status as Attendance['status'],
          note: row.note,
          recordedBy: row.recordedBy,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        }),
      )
    },
    async upsertAttendance(row) {
      const existing = await db
        .select()
        .from(schema.attendance)
        .where(
          and(
            eq(schema.attendance.classId, row.classId),
            eq(schema.attendance.studentId, row.studentId),
            eq(schema.attendance.date, row.date),
          ),
        )
      if (existing[0]) {
        await db
          .update(schema.attendance)
          .set({
            status: row.status,
            note: row.note,
            recordedBy: row.recordedBy,
            updatedAt: row.updatedAt,
          })
          .where(eq(schema.attendance.id, existing[0].id))
        return
      }
      await db.insert(schema.attendance).values(row)
    },
    async listNotes() {
      return (await db.select().from(schema.progressNotes)).map(
        (row): ProgressNote => ({
          id: row.id,
          studentId: row.studentId,
          teacherId: row.teacherId,
          classId: row.classId,
          subject: row.subject,
          body: row.body,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        }),
      )
    },
    async getNote(id) {
      const rows = await db.select().from(schema.progressNotes).where(eq(schema.progressNotes.id, id))
      const row = rows[0]
      if (!row) return null
      return {
        id: row.id,
        studentId: row.studentId,
        teacherId: row.teacherId,
        classId: row.classId,
        subject: row.subject,
        body: row.body,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }
    },
    async insertNote(row) {
      await db.insert(schema.progressNotes).values(row)
    },
    async updateNote(row) {
      await db
        .update(schema.progressNotes)
        .set({ subject: row.subject, body: row.body, updatedAt: row.updatedAt })
        .where(eq(schema.progressNotes.id, row.id))
    },
    async listMeetings() {
      return (await db.select().from(schema.meetings)).map(
        (row): Meeting => ({
          id: row.id,
          title: row.title,
          studentId: row.studentId,
          parentId: row.parentId,
          teacherId: row.teacherId,
          scheduledBy: row.scheduledBy,
          startsAt: row.startsAt,
          endsAt: row.endsAt,
          location: row.location,
          agenda: row.agenda,
          response: row.response as Meeting['response'],
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        }),
      )
    },
    async getMeeting(id) {
      const rows = await db.select().from(schema.meetings).where(eq(schema.meetings.id, id))
      const row = rows[0]
      if (!row) return null
      return {
        id: row.id,
        title: row.title,
        studentId: row.studentId,
        parentId: row.parentId,
        teacherId: row.teacherId,
        scheduledBy: row.scheduledBy,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        location: row.location,
        agenda: row.agenda,
        response: row.response as Meeting['response'],
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }
    },
    async insertMeeting(row) {
      await db.insert(schema.meetings).values(row)
    },
    async updateMeeting(row) {
      await db
        .update(schema.meetings)
        .set({
          title: row.title,
          response: row.response,
          agenda: row.agenda,
          location: row.location,
          startsAt: row.startsAt,
          endsAt: row.endsAt,
          updatedAt: row.updatedAt,
        })
        .where(eq(schema.meetings.id, row.id))
    },
    async listAnnouncements() {
      return (await db.select().from(schema.announcements)).map(
        (row): Announcement => ({
          id: row.id,
          scope: row.scope as Announcement['scope'],
          classId: row.classId,
          authorId: row.authorId,
          title: row.title,
          body: row.body,
          requiresAck: bool(row.requiresAck),
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        }),
      )
    },
    async getAnnouncement(id) {
      const rows = await db.select().from(schema.announcements).where(eq(schema.announcements.id, id))
      const row = rows[0]
      if (!row) return null
      return {
        id: row.id,
        scope: row.scope as Announcement['scope'],
        classId: row.classId,
        authorId: row.authorId,
        title: row.title,
        body: row.body,
        requiresAck: bool(row.requiresAck),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }
    },
    async insertAnnouncement(row) {
      await db.insert(schema.announcements).values({ ...row, requiresAck: row.requiresAck ? 1 : 0 })
    },
    async listAcks() {
      return (await db.select().from(schema.announcementAcks)).map(
        (row): AnnouncementAck => ({
          id: row.id,
          announcementId: row.announcementId,
          userId: row.userId,
          studentId: row.studentId,
          signedName: row.signedName,
          createdAt: row.createdAt,
        }),
      )
    },
    async insertAck(row) {
      await db.insert(schema.announcementAcks).values(row)
    },
    async listNotifications() {
      return (await db.select().from(schema.notifications)).map(
        (row): Notification => ({
          id: row.id,
          userId: row.userId,
          kind: row.kind,
          title: row.title,
          body: row.body,
          href: row.href,
          readAt: row.readAt,
          deliveryLabel: row.deliveryLabel,
          createdAt: row.createdAt,
        }),
      )
    },
    async insertNotification(row) {
      await db.insert(schema.notifications).values(row)
    },
    async updateNotification(row) {
      await db
        .update(schema.notifications)
        .set({ readAt: row.readAt })
        .where(eq(schema.notifications.id, row.id))
    },
    async listAudit() {
      return (await db.select().from(schema.auditEvents)).map(
        (row): AuditEvent => ({
          id: row.id,
          actorId: row.actorId,
          action: row.action,
          entityType: row.entityType,
          entityId: row.entityId,
          detailJson: row.detailJson,
          createdAt: row.createdAt,
        }),
      )
    },
    async insertAudit(row) {
      await db.insert(schema.auditEvents).values(row)
    },
    async saveAttachment(ownerId, dataUrl) {
      await db.delete(schema.attachmentChunks).where(eq(schema.attachmentChunks.ownerId, ownerId))
      if (!dataUrl) return
      const parts: { id: string; ownerId: string; seq: number; data: string }[] = []
      for (let index = 0; index < dataUrl.length; index += CHUNK) {
        parts.push({
          id: crypto.randomUUID(),
          ownerId,
          seq: parts.length,
          data: dataUrl.slice(index, index + CHUNK),
        })
      }
      if (parts.length) await db.insert(schema.attachmentChunks).values(parts)
    },
    async readAttachment(ownerId) {
      const rows = await db
        .select()
        .from(schema.attachmentChunks)
        .where(eq(schema.attachmentChunks.ownerId, ownerId))
      if (!rows.length) return null
      return rows
        .sort((a, b) => a.seq - b.seq)
        .map((row) => row.data)
        .join('')
    },
    async reset() {
      for (const table of DELETE_ORDER) {
        await d1.prepare(`DELETE FROM ${table}`).run()
      }
      await applySeed(repo)
    },
  }

  return repo
}
