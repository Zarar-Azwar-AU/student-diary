import type { Repo } from '../db/repo'
import { buildSeedPlan } from './plan'

export async function applySeed(repo: Repo, now = new Date()): Promise<void> {
  const plan = buildSeedPlan(now)
  for (const row of plan.users) await repo.insertUser(row)
  for (const row of plan.classes) await repo.insertClass(row)
  for (const row of plan.assignments) await repo.insertAssignment(row)
  for (const row of plan.links) await repo.insertLink(row)
  for (const row of plan.homework) await repo.insertHomework(row)
  for (const row of plan.statuses) await repo.upsertHomeworkStatus(row)
  for (const row of plan.comments) await repo.insertComment(row)
  for (const row of plan.attendance) await repo.upsertAttendance(row)
  for (const row of plan.notes) await repo.insertNote(row)
  for (const row of plan.meetings) await repo.insertMeeting(row)
  for (const row of plan.announcements) await repo.insertAnnouncement(row)
  for (const row of plan.notifications) await repo.insertNotification(row)
  for (const row of plan.audit) await repo.insertAudit(row)
  await repo.saveSettings(plan.settings)
}
