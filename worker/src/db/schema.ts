import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const schoolSettings = sqliteTable('school_settings', {
  id: text('id').primaryKey(),
  schoolName: text('school_name').notNull(),
  academicYear: text('academic_year').notNull(),
  termLabel: text('term_label').notNull(),
  ready: integer('ready').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull(),
  status: text('status').notNull(),
  initials: text('initials').notNull(),
  classId: text('class_id'),
  studentNumber: text('student_number'),
  listedInDemo: integer('listed_in_demo').notNull(),
  preferencesJson: text('preferences_json').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const classes = sqliteTable('classes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  gradeLabel: text('grade_label').notNull(),
  room: text('room').notNull(),
  leadTeacherId: text('lead_teacher_id').notNull(),
  scheduleJson: text('schedule_json').notNull(),
  createdAt: text('created_at').notNull(),
})

export const teacherAssignments = sqliteTable('teacher_assignments', {
  id: text('id').primaryKey(),
  teacherId: text('teacher_id').notNull(),
  classId: text('class_id').notNull(),
  isLead: integer('is_lead').notNull(),
})

export const guardianLinks = sqliteTable('guardian_links', {
  id: text('id').primaryKey(),
  parentId: text('parent_id').notNull(),
  studentId: text('student_id').notNull(),
  relationship: text('relationship').notNull(),
  status: text('status').notNull(),
  createdAt: text('created_at').notNull(),
})

export const homework = sqliteTable('homework', {
  id: text('id').primaryKey(),
  classId: text('class_id').notNull(),
  teacherId: text('teacher_id').notNull(),
  subject: text('subject').notNull(),
  title: text('title').notNull(),
  instructions: text('instructions').notNull(),
  dueAt: text('due_at').notNull(),
  lifecycle: text('lifecycle').notNull(),
  hasImage: integer('has_image').notNull(),
  imageName: text('image_name'),
  imageMime: text('image_mime'),
  imageBytes: integer('image_bytes'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const homeworkStatus = sqliteTable('homework_status', {
  id: text('id').primaryKey(),
  homeworkId: text('homework_id').notNull(),
  studentId: text('student_id').notNull(),
  state: text('state').notNull(),
  completedAt: text('completed_at'),
  flagReason: text('flag_reason'),
  updatedAt: text('updated_at').notNull(),
})

export const homeworkComments = sqliteTable('homework_comments', {
  id: text('id').primaryKey(),
  homeworkId: text('homework_id').notNull(),
  studentId: text('student_id').notNull(),
  authorId: text('author_id').notNull(),
  body: text('body').notNull(),
  createdAt: text('created_at').notNull(),
})

export const attendance = sqliteTable('attendance', {
  id: text('id').primaryKey(),
  classId: text('class_id').notNull(),
  studentId: text('student_id').notNull(),
  date: text('date').notNull(),
  status: text('status').notNull(),
  note: text('note'),
  recordedBy: text('recorded_by').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const progressNotes = sqliteTable('progress_notes', {
  id: text('id').primaryKey(),
  studentId: text('student_id').notNull(),
  teacherId: text('teacher_id').notNull(),
  classId: text('class_id').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const meetings = sqliteTable('meetings', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  studentId: text('student_id').notNull(),
  parentId: text('parent_id').notNull(),
  teacherId: text('teacher_id').notNull(),
  scheduledBy: text('scheduled_by').notNull(),
  startsAt: text('starts_at').notNull(),
  endsAt: text('ends_at').notNull(),
  location: text('location').notNull(),
  agenda: text('agenda').notNull(),
  response: text('response').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const announcements = sqliteTable('announcements', {
  id: text('id').primaryKey(),
  scope: text('scope').notNull(),
  classId: text('class_id'),
  authorId: text('author_id').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  requiresAck: integer('requires_ack').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const announcementAcks = sqliteTable('announcement_acknowledgments', {
  id: text('id').primaryKey(),
  announcementId: text('announcement_id').notNull(),
  userId: text('user_id').notNull(),
  studentId: text('student_id'),
  signedName: text('signed_name').notNull(),
  createdAt: text('created_at').notNull(),
})

export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  kind: text('kind').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  href: text('href'),
  readAt: text('read_at'),
  deliveryLabel: text('delivery_label').notNull(),
  createdAt: text('created_at').notNull(),
})

export const auditEvents = sqliteTable('audit_events', {
  id: text('id').primaryKey(),
  actorId: text('actor_id').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  detailJson: text('detail_json').notNull(),
  createdAt: text('created_at').notNull(),
})

export const attachmentChunks = sqliteTable('attachment_chunks', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  seq: integer('seq').notNull(),
  data: text('data').notNull(),
})
