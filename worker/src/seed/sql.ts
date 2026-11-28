import type { SeedPlan } from './plan'

function q(value: string | number | null | boolean): string {
  if (value === null) return 'NULL'
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (typeof value === 'number') return String(value)
  return `'${value.replace(/'/g, "''")}'`
}

export function planToSql(plan: SeedPlan): string {
  const lines: string[] = [
    '-- Generated from worker/src/seed/plan.ts. Do not edit by hand.',
    'DELETE FROM attachment_chunks;',
    'DELETE FROM audit_events;',
    'DELETE FROM notifications;',
    'DELETE FROM announcement_acknowledgments;',
    'DELETE FROM announcements;',
    'DELETE FROM meetings;',
    'DELETE FROM progress_notes;',
    'DELETE FROM attendance;',
    'DELETE FROM homework_comments;',
    'DELETE FROM homework_status;',
    'DELETE FROM homework;',
    'DELETE FROM guardian_links;',
    'DELETE FROM teacher_assignments;',
    'DELETE FROM classes;',
    'DELETE FROM users;',
    'DELETE FROM school_settings;',
  ]

  for (const row of plan.users) {
    lines.push(
      `INSERT INTO users (id, email, display_name, role, status, initials, class_id, student_number, listed_in_demo, preferences_json, created_at, updated_at) VALUES (${[
        q(row.id),
        q(row.email),
        q(row.displayName),
        q(row.role),
        q(row.status),
        q(row.initials),
        q(row.classId),
        q(row.studentNumber),
        q(row.listedInDemo),
        q(JSON.stringify(row.preferences)),
        q(row.createdAt),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.classes) {
    lines.push(
      `INSERT INTO classes (id, name, grade_label, room, lead_teacher_id, schedule_json, created_at) VALUES (${[
        q(row.id),
        q(row.name),
        q(row.gradeLabel),
        q(row.room),
        q(row.leadTeacherId),
        q(JSON.stringify(row.schedule)),
        q(row.createdAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.assignments) {
    lines.push(
      `INSERT INTO teacher_assignments (id, teacher_id, class_id, is_lead) VALUES (${[
        q(row.id),
        q(row.teacherId),
        q(row.classId),
        q(row.isLead),
      ].join(', ')});`,
    )
  }

  for (const row of plan.links) {
    lines.push(
      `INSERT INTO guardian_links (id, parent_id, student_id, relationship, status, created_at) VALUES (${[
        q(row.id),
        q(row.parentId),
        q(row.studentId),
        q(row.relationship),
        q(row.status),
        q(row.createdAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.homework) {
    lines.push(
      `INSERT INTO homework (id, class_id, teacher_id, subject, title, instructions, due_at, lifecycle, has_image, image_name, image_mime, image_bytes, created_at, updated_at) VALUES (${[
        q(row.id),
        q(row.classId),
        q(row.teacherId),
        q(row.subject),
        q(row.title),
        q(row.instructions),
        q(row.dueAt),
        q(row.lifecycle),
        q(row.hasImage),
        q(row.imageName),
        q(row.imageMime),
        q(row.imageBytes),
        q(row.createdAt),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.statuses) {
    lines.push(
      `INSERT INTO homework_status (id, homework_id, student_id, state, completed_at, flag_reason, updated_at) VALUES (${[
        q(row.id),
        q(row.homeworkId),
        q(row.studentId),
        q(row.state),
        q(row.completedAt),
        q(row.flagReason),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.comments) {
    lines.push(
      `INSERT INTO homework_comments (id, homework_id, student_id, author_id, body, created_at) VALUES (${[
        q(row.id),
        q(row.homeworkId),
        q(row.studentId),
        q(row.authorId),
        q(row.body),
        q(row.createdAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.attendance) {
    lines.push(
      `INSERT INTO attendance (id, class_id, student_id, date, status, note, recorded_by, created_at, updated_at) VALUES (${[
        q(row.id),
        q(row.classId),
        q(row.studentId),
        q(row.date),
        q(row.status),
        q(row.note),
        q(row.recordedBy),
        q(row.createdAt),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.notes) {
    lines.push(
      `INSERT INTO progress_notes (id, student_id, teacher_id, class_id, subject, body, created_at, updated_at) VALUES (${[
        q(row.id),
        q(row.studentId),
        q(row.teacherId),
        q(row.classId),
        q(row.subject),
        q(row.body),
        q(row.createdAt),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.meetings) {
    lines.push(
      `INSERT INTO meetings (id, title, student_id, parent_id, teacher_id, scheduled_by, starts_at, ends_at, location, agenda, response, created_at, updated_at) VALUES (${[
        q(row.id),
        q(row.title),
        q(row.studentId),
        q(row.parentId),
        q(row.teacherId),
        q(row.scheduledBy),
        q(row.startsAt),
        q(row.endsAt),
        q(row.location),
        q(row.agenda),
        q(row.response),
        q(row.createdAt),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.announcements) {
    lines.push(
      `INSERT INTO announcements (id, scope, class_id, author_id, title, body, requires_ack, created_at, updated_at) VALUES (${[
        q(row.id),
        q(row.scope),
        q(row.classId),
        q(row.authorId),
        q(row.title),
        q(row.body),
        q(row.requiresAck),
        q(row.createdAt),
        q(row.updatedAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.notifications) {
    lines.push(
      `INSERT INTO notifications (id, user_id, kind, title, body, href, read_at, delivery_label, created_at) VALUES (${[
        q(row.id),
        q(row.userId),
        q(row.kind),
        q(row.title),
        q(row.body),
        q(row.href),
        q(row.readAt),
        q(row.deliveryLabel),
        q(row.createdAt),
      ].join(', ')});`,
    )
  }

  for (const row of plan.audit) {
    lines.push(
      `INSERT INTO audit_events (id, actor_id, action, entity_type, entity_id, detail_json, created_at) VALUES (${[
        q(row.id),
        q(row.actorId),
        q(row.action),
        q(row.entityType),
        q(row.entityId),
        q(row.detailJson),
        q(row.createdAt),
      ].join(', ')});`,
    )
  }

  lines.push(
    `INSERT INTO school_settings (id, school_name, academic_year, term_label, ready, updated_at) VALUES (${[
      q(plan.settings.id),
      q(plan.settings.schoolName),
      q(plan.settings.academicYear),
      q(plan.settings.termLabel),
      q(plan.settings.ready),
      q(plan.settings.updatedAt),
    ].join(', ')});`,
  )

  return `${lines.join('\n')}\n`
}
